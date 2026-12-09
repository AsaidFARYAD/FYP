// Performance check for PER-1, PER-2 and PER-4 on the data size of SCA-2 (D-77).
//
//   $env:PERF_MONGODB_URI = "mongodb://127.0.0.1:27017/community_hub_perf"
//   npm run perf:check
//
// It uses its own database (the name must contain "perf"), fills it with 10,000
// generated providers around Vehari, starts the API inside this process on a free port,
// measures, prints the results and deletes the database again. Real data is never touched.
// Each simulated member gets its own X-Forwarded-For address, as a host's proxy would
// report it, so the per-IP rate limit (SEC-7) treats them as different people.
// The AI service part runs only if the AI service is running.
import { performance } from 'node:perf_hooks';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/database/connect.js';
import { User, ProviderProfile, Category, Setting } from '../src/models/index.js';
import { callAi } from '../src/modules/matching/aiClient.js';

const PROVIDERS = 10_000; // SCA-2
const VEHARI = { lat: 30.045, lng: 72.351 };

const uri = process.env.PERF_MONGODB_URI ?? '';
const dbName = uri.split('/').pop().split('?')[0];
if (!dbName.toLowerCase().includes('perf')) {
  console.error('Set PERF_MONGODB_URI to a database whose name contains "perf", e.g. mongodb://127.0.0.1:27017/community_hub_perf');
  process.exit(1);
}

const percentile = (list, p) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.ceil((p / 100) * list.length) - 1)];
const ms = (n) => `${Math.round(n)} ms`;

// A point within about 15 km of Vehari.
function nearVehari(i) {
  const angle = (i * 137.5 * Math.PI) / 180;
  const km = (i % 150) / 10;
  return [VEHARI.lng + (km / 96) * Math.cos(angle), VEHARI.lat + (km / 111) * Math.sin(angle)];
}

async function seed() {
  const categories = await Category.insertMany(
    Array.from({ length: 15 }, (_, i) => ({ name: `Perf Service ${i + 1}`, type: 'service', keywords: [`perfword${i + 1}`] })),
  );
  await Setting.create({});
  // One fixed hash: the login is not measured, so bcrypt is not needed 10,000 times.
  const passwordHash = '$2b$10$abcdefghijklmnopqrstuuJ8Kx6pQ6Wg6kq2o1n0yH1yH1yH1yH1y';
  const users = [];
  const profiles = [];
  for (let i = 0; i < PROVIDERS; i += 1) {
    const userId = new mongoose.Types.ObjectId();
    users.push({
      _id: userId, name: `Perf Provider ${i}`, email: `perf${i}@perf.communityhub.invalid`,
      phone: `039${String(i).padStart(8, '0')}`, passwordHash, role: 'provider', area: 'Vehari', emailVerified: true,
    });
    profiles.push({
      userId, categoryIds: [categories[i % 15]._id], skills: ['perf'], serviceRadiusKm: 10 + (i % 15),
      serviceLocation: { type: 'Point', coordinates: nearVehari(i) },
      verification: { status: i % 4 === 0 ? 'unverified' : 'verified' },
      availability: ['available', 'busy', 'off'][i % 3],
      ratingAvg: (i % 50) / 10, ratingCount: i % 40, acceptedJobs: i % 20, completedJobs: Math.max(0, (i % 20) - (i % 3)),
      visitCharge: 300 + (i % 10) * 100,
    });
  }
  await User.insertMany(users, { lean: true });
  await ProviderProfile.insertMany(profiles, { lean: true });
  await Promise.all([User.syncIndexes(), ProviderProfile.syncIndexes(), Category.syncIndexes()]);
  return categories;
}

// Runs `count` tasks, at most `width` at the same time; returns each task's time.
async function runPool(count, width, task) {
  const times = [];
  let next = 0;
  const worker = async () => {
    while (next < count) {
      const i = next++;
      const start = performance.now();
      await task(i);
      times.push(performance.now() - start);
    }
  };
  await Promise.all(Array.from({ length: width }, worker));
  return times;
}

async function main() {
  await connectDatabase(uri);
  await mongoose.connection.dropDatabase();
  console.log(`Filling ${dbName} with ${PROVIDERS} providers...`);
  const categories = await seed();

  const server = createApp().listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const results = [];
  let errors = 0;
  const byPage = new Map(); // PER-4 breakdown: request kind -> times
  const get = async (path, ip, kind) => {
    const start = performance.now();
    try {
      const res = await fetch(base + path, { headers: { 'X-Forwarded-For': ip } });
      await res.arrayBuffer();
      if (!res.ok) errors += 1;
    } catch {
      errors += 1;
    }
    if (kind) byPage.set(kind, [...(byPage.get(kind) ?? []), performance.now() - start]);
  };
  const ip = (n) => `10.${(n >> 16) & 255}.${(n >> 8) & 255}.${n & 255}`;

  // PER-1: 95% of searches within 3 s. 200 searches, 20 at a time, each from its own member.
  errors = 0;
  const searchTimes = await runPool(200, 20, (i) => {
    const c = categories[i % 15]._id;
    const paths = [
      `/api/search/providers?categoryId=${c}&lat=${VEHARI.lat}&lng=${VEHARI.lng}`,
      `/api/search/providers?q=perfword${(i % 15) + 1}&lat=${VEHARI.lat}&lng=${VEHARI.lng}&sort=rating`,
      `/api/search/providers?categoryId=${c}&lat=${VEHARI.lat}&lng=${VEHARI.lng}&verified=true&availability=available&minRating=3`,
    ];
    return get(paths[i % 3], ip(i + 1));
  });
  results.push({ id: 'PER-1', what: '200 provider searches over 10,000 providers, 20 at a time', p95: percentile(searchTimes, 95), limit: 3000, errors });

  // PER-4: 100 members at the same time, each opening five pages' worth of data.
  errors = 0;
  const userTimes = await runPool(100, 100, async (u) => {
    const from = ip(10_000 + u);
    await get('/api/categories?type=service', from, 'categories');
    await get(`/api/search/providers?lat=${VEHARI.lat}&lng=${VEHARI.lng}`, from, 'all providers near');
    await get(`/api/search/shops?lat=${VEHARI.lat}&lng=${VEHARI.lng}`, from, 'shops near');
    await get(`/api/search/providers?categoryId=${categories[u % 15]._id}&lat=${VEHARI.lat}&lng=${VEHARI.lng}&page=2`, from, 'one service, page 2');
    await get('/api/health', from, 'health');
  });
  for (const [kind, list] of byPage) console.log(`  PER-4 ${kind}: 95% within ${ms(percentile(list, 95))}`);
  results.push({ id: 'PER-4', what: '100 members at once, 5 requests each (500 requests)', p95: percentile(userTimes, 95), limit: null, errors });

  // PER-2: category prediction within 1 s and ranking of 500 providers within 2 s (AI service).
  try {
    const predictTimes = await runPool(50, 5, () => callAi('/predict-category', { text: 'AC thanda nahi kar raha, gas check karni hai' }));
    results.push({ id: 'PER-2a', what: '50 category predictions (AI service), 5 at a time', p95: percentile(predictTimes, 95), limit: 1000, errors: 0 });
    const candidates = Array.from({ length: 500 }, (_, i) => ({
      id: `p${i}`, skillMatch: i % 2 ? 1 : 0.5, distanceKm: i % 10, ratingAvg: (i % 50) / 10, ratingCount: i % 40,
      reliability: (i % 10) / 10, availability: i % 3 ? 'available' : 'busy',
    }));
    const rankTimes = await runPool(10, 1, () => callAi('/recommend', {
      weights: { w1: 0.35, w2: 0.25, w3: 0.2, w4: 0.1, w5: 0.1 }, dMaxKm: 10, meanRating: 3.5, priorCount: 5, candidates,
    }));
    results.push({ id: 'PER-2b', what: 'ranking 500 providers (AI service), 10 times', p95: percentile(rankTimes, 95), limit: 2000, errors: 0 });
  } catch (err) {
    console.log(`AI service not measured (${err.message}). Start it with: npm run dev:ai`);
  }

  server.close();
  await mongoose.connection.dropDatabase();
  await disconnectDatabase();

  console.log('\nResult (local machine, not a 4G phone):');
  for (const r of results) {
    const pass = r.errors === 0 && (r.limit === null || r.p95 <= r.limit);
    console.log(`${pass ? 'PASS' : 'FAIL'}  ${r.id.padEnd(6)} 95% within ${ms(r.p95).padStart(8)}${r.limit ? ` (limit ${ms(r.limit)})` : ''}, errors ${r.errors}  ${r.what}`);
    if (!pass) process.exitCode = 1;
  }
  console.log(`\n${dbName} was deleted again.`);
}

main().catch(async (err) => {
  console.error('Performance check failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
