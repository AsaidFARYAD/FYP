// DEVELOPMENT ONLY (D-83): fills the local database with realistic demo data, so the
// screens look like a real community for the SDD screenshots and the final demo.
// It creates, around Vehari:
//   - an administrator (dev only, like dev:postman-accounts; the real one comes from seed:admin)
//   - four customers, ten verified providers, one provider waiting for verification and one
//     provider who asked for a service that is not listed (D-82)
//   - two approved shops with catalogues and one shop waiting for approval
//   - open, assigned and completed jobs with offers, messages, reviews and notifications
//   - one open report for the moderation queue
// Every account uses a fixed test email (demo.*@example.com). Running the script again
// first removes the old demo data. It refuses to run when NODE_ENV is "production".
// Work photos are copies of the licensed service photos in client/src/assets/photos/tiles
// (see CREDITS.md there); the CNIC images are grey placeholders, not real cards.
//
//   npm run dev:demo-data            create (or re-create) the demo data
//   npm run dev:demo-data -- remove  only remove it
import bcrypt from 'bcrypt';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withDatabase } from './lib/withDatabase.js';
import {
  User, ProviderProfile, Category, JobRequest, Offer, Notification, Shop, CatalogueItem,
  Review, Report, Message, AdminLog,
} from '../src/models/index.js';
import { saveImage, deleteImage } from '../src/utils/fileStorage.js';
import { refreshRating } from '../src/modules/reviews/reviews.service.js';
import {
  ROLES, VERIFICATION_STATUS, JOB_STATUS, JOB_VISIBILITY, OFFER_STATUS, SHOP_STATUS,
  REVIEW_TARGET, REPORT_TARGET, NOTIFICATION_TYPE, SERVICE_REQUEST_STATUS, CATALOGUE_ITEM_TYPE,
} from '../src/constants/enums.js';

if (process.env.NODE_ENV === 'production') {
  console.error('dev:demo-data is for development only.');
  process.exit(1);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const TILES = path.join(here, '../../client/src/assets/photos/tiles');
const ASSETS = path.join(here, 'demo-assets');
const PASSWORD = 'Demo12345';
const EMAIL = /^demo\.[a-z0-9.]+@example\.com$/;
const MODEL_VERSION = 'v20261209-123128';

const DAY = 24 * 60 * 60 * 1000;
const ago = (days) => new Date(Date.now() - days * DAY);
const point = (lat, lng) => ({ type: 'Point', coordinates: [lng, lat] });

// ---- people ------------------------------------------------------------------------------

const CUSTOMERS = [
  { key: 'usman', name: 'Usman Tariq', area: 'Block C, Vehari', lat: 30.0452, lng: 72.3501 },
  { key: 'ayesha', name: 'Ayesha Khan', area: 'Model Town, Vehari', lat: 30.0398, lng: 72.3425 },
  { key: 'bilal', name: 'Bilal Ahmed', area: 'Karkhana Bazar, Vehari', lat: 30.0487, lng: 72.3552 },
  { key: 'nadia', name: 'Nadia Perveen', area: 'Officers Colony, Vehari', lat: 30.0361, lng: 72.3478 },
];

// photos: file names in client/src/assets/photos/tiles
const PROVIDERS = [
  { key: 'asif', name: 'Muhammad Asif', cat: 'AC & Refrigeration Repair', area: 'Block C, Vehari', lat: 30.0461, lng: 72.3482, years: 8, charge: 500, skills: ['split AC', 'gas refill', 'fridge repair'], bio: 'AC and fridge repair at home. Split and window AC, gas filling and service.', hours: '9 AM - 8 PM', photos: ['ac.jpg'] },
  { key: 'waqas', name: 'Waqas Anjum', cat: 'AC & Refrigeration Repair', area: 'Ludden Road, Vehari', lat: 30.0512, lng: 72.3571, years: 5, charge: 400, skills: ['AC service', 'inverter AC'], bio: 'AC service, installation and inverter AC repair.', hours: '10 AM - 9 PM', photos: ['ac.jpg'] },
  { key: 'imran', name: 'Imran Ali', cat: 'Electrician', area: 'Model Town, Vehari', lat: 30.0405, lng: 72.3441, years: 10, charge: 300, skills: ['house wiring', 'UPS', 'solar'], bio: 'House wiring, UPS and fan installation, fault finding.', hours: '8 AM - 7 PM', photos: ['electrician2.jpg'] },
  { key: 'shahid', name: 'Shahid Hussain', cat: 'Plumber', area: 'Karkhana Bazar, Vehari', lat: 30.0478, lng: 72.3533, years: 12, charge: 300, skills: ['leakage', 'motor fitting', 'bathroom fittings'], bio: 'Water leakage, motor and tank fitting, new bathroom fittings.', hours: '8 AM - 6 PM', photos: ['plumber.jpg'] },
  { key: 'naveed', name: 'Naveed Akhtar', cat: 'Carpenter', area: 'Club Road, Vehari', lat: 30.0425, lng: 72.3398, years: 15, charge: 400, skills: ['furniture repair', 'doors', 'kitchen cabinets'], bio: 'Furniture repair, doors, windows and kitchen cabinets.', hours: '9 AM - 6 PM', photos: ['carpenter.jpg'] },
  { key: 'zubair', name: 'Zubair Ahmad', cat: 'Painter', area: 'Officers Colony, Vehari', lat: 30.0372, lng: 72.3469, years: 7, charge: 0, skills: ['wall paint', 'distemper', 'polish'], bio: 'House paint, distemper and wood polish. Free visit for estimate.', hours: '8 AM - 6 PM', photos: ['painter.jpg'] },
  { key: 'kashif', name: 'Kashif Mehmood', cat: 'Mobile & Computer Repair', area: 'Main Bazar, Vehari', lat: 30.0449, lng: 72.3527, years: 6, charge: 200, skills: ['screen change', 'laptop', 'software'], bio: 'Mobile screen and battery change, laptop repair, Windows installation.', hours: '11 AM - 10 PM', photos: ['mobile.jpg'] },
  { key: 'rizwan', name: 'Rizwan Saeed', cat: 'Motor Mechanic', area: 'Multan Road, Vehari', lat: 30.0531, lng: 72.3462, years: 9, charge: 300, skills: ['bike', 'car tuning', 'oil change'], bio: 'Bike and car mechanic. Tuning, oil change and brakes.', hours: '9 AM - 8 PM', photos: ['mechanic.jpg'], availability: 'busy' },
  { key: 'sana', name: 'Sana Bibi', cat: 'Tailor', area: 'Model Town, Vehari', lat: 30.0391, lng: 72.3437, years: 11, charge: 0, skills: ['ladies suits', 'alteration'], bio: 'Ladies suits stitching and alteration. Pick up from home.', hours: '10 AM - 6 PM', photos: ['tailor.jpg'] },
  { key: 'hamid', name: 'Hamid Raza', cat: 'Home Tutor', area: 'Block C, Vehari', lat: 30.0441, lng: 72.3494, years: 4, charge: 0, skills: ['maths', 'physics', 'matric'], bio: 'Maths and physics tuition for matric and FSc students at home.', hours: '4 PM - 8 PM', photos: ['tutor.jpg'] },
];

// Waiting for the administrator: one CNIC verification and one new-service request (D-82).
const PENDING_PROVIDER = { key: 'faisal', name: 'Faisal Iqbal', cat: 'Welder', area: 'Industrial Area, Vehari', lat: 30.0554, lng: 72.3602, years: 6, charge: 300, skills: ['gates', 'grills'], bio: 'Iron gates, window grills and repair welding.', hours: '9 AM - 6 PM', photos: ['welder.jpg'] };
const REQUEST_PROVIDER = { key: 'adeel', name: 'Adeel Raza', cat: 'Electrician', area: 'Ludden Road, Vehari', lat: 30.0503, lng: 72.3584, years: 3, charge: 500, skills: ['solar panels', 'inverters'], bio: 'Solar panel and inverter installation for homes and shops.', hours: '9 AM - 6 PM', photos: ['electrician2.jpg'], requestedService: 'Solar Panel Installer' };

const SHOP_OWNERS = [
  { key: 'madina', name: 'Haji Abdul Rehman' },
  { key: 'alrehman', name: 'Tahir Mehmood' },
  { key: 'city', name: 'Dr. Saima Aslam' },
];

// ---- helpers -----------------------------------------------------------------------------

let phoneCounter = 0;
const nextPhone = () => `0399000${String(500 + ++phoneCounter).padStart(4, '0')}`;
const emailOf = (key) => `demo.${key}@example.com`;

async function copyPhoto(dir, file, folder, { isPrivate = false } = {}) {
  const buffer = await fs.readFile(path.join(dir, file));
  return saveImage({ buffer, ext: 'jpg' }, { folder, isPrivate });
}

async function createUser(key, name, role, area, lat, lng, passwordHash) {
  return User.create({
    name, email: emailOf(key), phone: nextPhone(), role, area, passwordHash, emailVerified: true,
    location: lat ? point(lat, lng) : undefined,
  });
}

// Moves the timestamps back so lists show a realistic history.
async function backdate(Model, id, createdAt) {
  await Model.collection.updateOne({ _id: id }, { $set: { createdAt, updatedAt: createdAt } });
}

// ---- remove ------------------------------------------------------------------------------

async function removeDemoData() {
  const users = await User.find({ email: EMAIL }).select('_id').lean();
  const ids = users.map((u) => u._id);
  const profiles = await ProviderProfile.find({ userId: { $in: ids } })
    .select('+verification.cnicFront +verification.cnicBack workPhotos profilePhoto').lean();
  for (const p of profiles) {
    for (const f of [p.verification?.cnicFront, p.verification?.cnicBack]) await deleteImage(f, { isPrivate: true });
    for (const f of [p.profilePhoto, ...(p.workPhotos ?? [])]) await deleteImage(f);
  }
  const jobs = await JobRequest.find({ customerId: { $in: ids } }).select('photos').lean();
  const jobIds = jobs.map((j) => j._id);
  for (const job of jobs) for (const f of job.photos ?? []) await deleteImage(f);
  const shops = await Shop.find({ ownerId: { $in: ids } }).lean();
  const shopIds = shops.map((s) => s._id);
  const items = await CatalogueItem.find({ shopId: { $in: shopIds } }).lean();
  for (const f of [...shops.flatMap((s) => [s.logo, ...(s.photos ?? [])]), ...items.map((i) => i.picture)]) await deleteImage(f);

  await Promise.all([
    Offer.deleteMany({ $or: [{ jobId: { $in: jobIds } }, { providerId: { $in: ids } }] }),
    Message.deleteMany({ jobId: { $in: jobIds } }),
    Review.deleteMany({ $or: [{ reviewerId: { $in: ids } }, { providerId: { $in: ids } }, { shopId: { $in: shopIds } }] }),
    Report.deleteMany({ $or: [{ reporterId: { $in: ids } }, { ownerId: { $in: ids } }] }),
    CatalogueItem.deleteMany({ shopId: { $in: shopIds } }),
    AdminLog.deleteMany({ adminId: { $in: ids } }),
    Notification.deleteMany({ userId: { $in: ids } }),
  ]);
  await JobRequest.deleteMany({ _id: { $in: jobIds } });
  await Shop.deleteMany({ _id: { $in: shopIds } });
  await ProviderProfile.deleteMany({ userId: { $in: ids } });
  await User.deleteMany({ _id: { $in: ids } });
  console.log(`Removed ${ids.length} demo accounts, ${jobs.length} jobs and ${shops.length} shops.`);
}

// ---- create ------------------------------------------------------------------------------

async function createProvider(p, passwordHash, categories, extra = {}) {
  const user = await createUser(p.key, p.name, ROLES.PROVIDER, p.area, p.lat, p.lng, passwordHash);
  const workPhotos = [];
  for (const f of p.photos) workPhotos.push(await copyPhoto(TILES, f, 'providers'));
  await ProviderProfile.create({
    userId: user._id,
    categoryIds: [categories[p.cat]._id],
    skills: p.skills,
    experienceYears: p.years,
    bio: p.bio,
    workingHours: p.hours,
    serviceLocation: point(p.lat, p.lng),
    serviceRadiusKm: 10,
    visitCharge: p.charge,
    workPhotos,
    availability: p.availability ?? 'available',
    verification: { status: VERIFICATION_STATUS.VERIFIED, reviewedAt: ago(30) },
    ...extra,
  });
  await backdate(User, user._id, ago(45));
  return user;
}

function prediction(categories, top) {
  return {
    top: top.map(([name, confidence]) => ({ categoryId: categories[name]._id, confidence })),
    modelVersion: MODEL_VERSION,
    changedByUser: false,
  };
}

// A finished job with its accepted offer and the customer's review.
async function completedJob({ customer, provider, cat, text, price, days, rating, comment, reply, categories }) {
  const c = categories[cat];
  const job = await JobRequest.create({
    customerId: customer._id, categoryId: c._id, description: text,
    location: customer.location, address: customer.area,
    status: JOB_STATUS.COMPLETED, assignedProviderId: provider._id, finalPrice: price,
    aiPrediction: prediction(categories, [[cat, 0.91]]),
    completedAt: ago(days), confirmedAt: ago(days), expiresAt: ago(days - 7),
    statusHistory: [
      { status: JOB_STATUS.OPEN, by: customer._id, at: ago(days + 2) },
      { status: JOB_STATUS.ASSIGNED, by: customer._id, at: ago(days + 1) },
      { status: JOB_STATUS.IN_PROGRESS, by: provider._id, at: ago(days) },
      { status: JOB_STATUS.COMPLETED, by: provider._id, at: ago(days) },
    ],
  });
  const offer = await Offer.create({ jobId: job._id, providerId: provider._id, price, estimatedTime: 'Same day', status: OFFER_STATUS.ACCEPTED });
  await JobRequest.updateOne({ _id: job._id }, { $set: { acceptedOfferId: offer._id } });
  await backdate(JobRequest, job._id, ago(days + 2));
  if (rating) {
    const review = await Review.create({
      reviewerId: customer._id, targetType: REVIEW_TARGET.PROVIDER, providerId: provider._id, jobId: job._id,
      rating, comment, reply: reply ? { text: reply, at: ago(days - 1) } : undefined,
    });
    await backdate(Review, review._id, ago(days - 1));
    await refreshRating(review);
  }
  return job;
}

await withDatabase(async () => {
  await removeDemoData();
  if (process.argv[2] === 'remove') return;

  const all = await Category.find({ isActive: true }).lean();
  const categories = Object.fromEntries(all.map((c) => [c.name, c]));
  const needed = [...PROVIDERS, PENDING_PROVIDER, REQUEST_PROVIDER].map((p) => p.cat).concat(['Electrical Goods', 'Grocery', 'Pharmacy']);
  const missing = needed.filter((n) => !categories[n]);
  if (missing.length) throw new Error(`Missing categories: ${[...new Set(missing)].join(', ')}. Run npm run seed:categories first.`);

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const admin = await createUser('admin', 'Demo Admin', ROLES.ADMIN, 'Vehari', null, null, passwordHash);

  const cust = {};
  for (const c of CUSTOMERS) {
    cust[c.key] = await createUser(c.key, c.name, ROLES.USER, c.area, c.lat, c.lng, passwordHash);
    await backdate(User, cust[c.key]._id, ago(40));
  }
  const prov = {};
  for (const p of PROVIDERS) prov[p.key] = await createProvider(p, passwordHash, categories);

  // Waiting for CNIC verification (admin queue, FR-9.1).
  const faisal = await createProvider(PENDING_PROVIDER, passwordHash, categories);
  await ProviderProfile.updateOne({ userId: faisal._id }, {
    $set: {
      'verification.status': VERIFICATION_STATUS.PENDING,
      'verification.cnicFront': await copyPhoto(ASSETS, 'cnic-placeholder-front.jpg', 'cnic', { isPrivate: true }),
      'verification.cnicBack': await copyPhoto(ASSETS, 'cnic-placeholder-back.jpg', 'cnic', { isPrivate: true }),
    },
    $unset: { 'verification.reviewedAt': '' },
  });

  // Asked for a service that is not listed (D-82).
  const adeel = await createProvider(REQUEST_PROVIDER, passwordHash, categories, {
    serviceRequest: { name: REQUEST_PROVIDER.requestedService, status: SERVICE_REQUEST_STATUS.PENDING, requestedAt: ago(1) },
  });
  await Notification.create({
    userId: admin._id, type: NOTIFICATION_TYPE.SERVICE_REQUEST, title: 'New service requested',
    message: `${adeel.name} asked to add "${REQUEST_PROVIDER.requestedService}".`, link: '/admin/categories',
  });

  // ---- completed jobs and reviews (ratings, reliability, monthly summary) ----
  const done = [
    ['asif', 'usman', 'AC & Refrigeration Repair', 'AC service karwani hai, cooling kam hai aur filter saaf karna hai.', 2500, 20, 5, 'Came on time and fixed the AC in one visit. Fair price.', 'Thank you Usman bhai!'],
    ['asif', 'nadia', 'AC & Refrigeration Repair', 'Fridge cooling nahi kar raha, gas check karni hai.', 3000, 12, 5, 'Very professional. Explained the problem clearly.'],
    ['asif', 'bilal', 'AC & Refrigeration Repair', 'Split AC ka outdoor fan awaz kar raha hai.', 1800, 6, 4, 'Good work, came a little late.'],
    ['waqas', 'ayesha', 'AC & Refrigeration Repair', 'New inverter AC install karna hai bedroom mein.', 3500, 9, 4, 'Neat installation.'],
    ['imran', 'ayesha', 'Electrician', 'Ghar ki wiring check karni hai, baar baar breaker trip ho raha hai.', 1500, 15, 5, 'Found the fault quickly. Highly recommended.', 'JazakAllah, happy to help.'],
    ['imran', 'usman', 'Electrician', 'Two ceiling fans aur ek UPS lagwana hai.', 2000, 4, 5, 'Excellent and safe work.'],
    ['shahid', 'bilal', 'Plumber', 'Kitchen ke sink ke neeche se pani leak ho raha hai.', 800, 10, 4, 'Fixed the leak, good behaviour.'],
    ['shahid', 'nadia', 'Plumber', 'Water motor fitting aur tank ki pipe change karni hai.', 2200, 3, 5, 'Did the full job in two hours.'],
    ['naveed', 'usman', 'Carpenter', 'Almari ka darwaza toot gaya hai aur kabzay change karne hain.', 1200, 18, 4, 'Good repair, reasonable rate.'],
    ['zubair', 'ayesha', 'Painter', 'Do kamron ka paint karwana hai, distemper.', 18000, 25, 5, 'Clean work and finished on time.'],
    ['kashif', 'bilal', 'Mobile & Computer Repair', 'Mobile ki screen toot gayi hai, Samsung A32.', 6500, 7, 4, 'Original screen, works fine.'],
    ['rizwan', 'usman', 'Motor Mechanic', 'Bike start nahi ho rahi, tuning karni hai.', 900, 14, 4, 'Bike runs smoothly now.'],
    ['sana', 'nadia', 'Tailor', 'Teen suits silwane hain, eid ke liye.', 4500, 22, 5, 'Perfect fitting, delivered before time.'],
    ['hamid', 'ayesha', 'Home Tutor', 'Matric maths ke liye tutor chahiye, hafte mein 4 din.', 8000, 5, 5, 'My son improved a lot in one month.'],
  ];
  for (const [p, c, cat, text, price, days, rating, comment, reply] of done) {
    await completedJob({ customer: cust[c], provider: prov[p], cat, text, price, days, rating, comment, reply, categories });
  }
  // Reliability counters (T_p = completed / accepted).
  for (const p of PROVIDERS) {
    const n = await JobRequest.countDocuments({ assignedProviderId: prov[p.key]._id, status: JOB_STATUS.COMPLETED });
    await ProviderProfile.updateOne({ userId: prov[p.key]._id }, { $set: { acceptedJobs: n, completedJobs: n } });
  }

  // ---- open job with offers (Usman) ----
  const acJob = await JobRequest.create({
    customerId: cust.usman._id, categoryId: categories['AC & Refrigeration Repair']._id,
    description: 'Ghar ka AC cooling nahi kar raha aur pani bhi tapak raha hai. Split AC 1.5 ton hai.',
    location: cust.usman.location, address: cust.usman.area, preferredAt: new Date(Date.now() + 1 * DAY),
    budgetMin: 2000, budgetMax: 3000, visibility: JOB_VISIBILITY.PUBLIC, status: JOB_STATUS.OPEN,
    aiPrediction: prediction(categories, [['AC & Refrigeration Repair', 0.92], ['Electrician', 0.05], ['Plumber', 0.01]]),
    expiresAt: new Date(Date.now() + 6 * DAY),
    statusHistory: [{ status: JOB_STATUS.OPEN, by: cust.usman._id, at: ago(1) }],
  });
  await backdate(JobRequest, acJob._id, ago(1));
  await Offer.create({ jobId: acJob._id, providerId: prov.asif._id, price: 2500, estimatedTime: 'Today, 2 hours', message: 'Gas check and full service included. I can come after Asr.' });
  await Offer.create({ jobId: acJob._id, providerId: prov.waqas._id, price: 2200, estimatedTime: 'Tomorrow morning', message: 'Will check the drain pipe and gas pressure.' });
  for (const p of ['asif', 'waqas']) {
    await Notification.create({ userId: cust.usman._id, type: NOTIFICATION_TYPE.OFFER_RECEIVED, title: 'New offer', message: `${prov[p].name} sent an offer on your AC job.`, link: `/jobs/${acJob._id}` });
  }

  // ---- another open job (Nadia), still waiting for offers ----
  const paintJob = await JobRequest.create({
    customerId: cust.nadia._id, categoryId: categories.Painter._id,
    description: 'Drawing room aur gate ka paint karwana hai. Pehle estimate chahiye.',
    location: cust.nadia.location, address: cust.nadia.area, preferredAt: new Date(Date.now() + 3 * DAY),
    visibility: JOB_VISIBILITY.PUBLIC, status: JOB_STATUS.OPEN,
    aiPrediction: prediction(categories, [['Painter', 0.88], ['Carpenter', 0.06], ['Mason', 0.03]]),
    expiresAt: new Date(Date.now() + 7 * DAY),
    statusHistory: [{ status: JOB_STATUS.OPEN, by: cust.nadia._id, at: new Date() }],
  });
  await Notification.create({ userId: prov.zubair._id, type: NOTIFICATION_TYPE.JOB_MATCH, title: 'New matching job', message: 'A new Painter job was posted in Officers Colony.', link: `/provider/jobs/${paintJob._id}` });

  // ---- assigned job with messages (Bilal and Shahid) ----
  const plumbJob = await JobRequest.create({
    customerId: cust.bilal._id, categoryId: categories.Plumber._id,
    description: 'Bathroom ka geyser connection leak kar raha hai, foran check karna hai.',
    location: cust.bilal.location, address: cust.bilal.area, preferredAt: new Date(Date.now() + 0.5 * DAY),
    visibility: JOB_VISIBILITY.PUBLIC, status: JOB_STATUS.ASSIGNED, assignedProviderId: prov.shahid._id,
    aiPrediction: prediction(categories, [['Plumber', 0.95]]),
    expiresAt: new Date(Date.now() + 6 * DAY),
    statusHistory: [
      { status: JOB_STATUS.OPEN, by: cust.bilal._id, at: ago(1) },
      { status: JOB_STATUS.ASSIGNED, by: cust.bilal._id, at: ago(0.5) },
    ],
  });
  await backdate(JobRequest, plumbJob._id, ago(1));
  const plumbOffer = await Offer.create({ jobId: plumbJob._id, providerId: prov.shahid._id, price: 1000, estimatedTime: 'Today evening', message: 'I will bring the fittings.', status: OFFER_STATUS.ACCEPTED });
  await JobRequest.updateOne({ _id: plumbJob._id }, { $set: { acceptedOfferId: plumbOffer._id } });
  await ProviderProfile.updateOne({ userId: prov.shahid._id }, { $inc: { acceptedJobs: 1 } });
  const chat = [
    [cust.bilal, prov.shahid, 'Assalam-o-Alaikum, aap kitne baje aa sakte hain?'],
    [prov.shahid, cust.bilal, 'Walaikum Assalam, 6 baje tak pohanch jaun ga.'],
    [cust.bilal, prov.shahid, 'Theek hai, ghar Karkhana Bazar mein masjid ke saath hai.'],
  ];
  for (const [from, to, text] of chat) await Message.create({ jobId: plumbJob._id, senderId: from._id, receiverId: to._id, text });
  await Notification.create({ userId: prov.shahid._id, type: NOTIFICATION_TYPE.OFFER_ACCEPTED, title: 'You were hired', message: 'Bilal Ahmed accepted your offer.', link: `/provider/jobs/${plumbJob._id}` });

  // ---- shops ----
  const owner = {};
  for (const o of SHOP_OWNERS) owner[o.key] = await createUser(o.key, o.name, ROLES.SHOP_OWNER, 'Vehari', null, null, passwordHash);
  const week = (open, close, closedDay) => ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
    .filter((d) => d !== closedDay).map((day) => ({ day, open, close }));

  const madina = await Shop.create({
    ownerId: owner.madina._id, categoryId: categories['Electrical Goods']._id, name: 'Madina Electric Store',
    description: 'Electrical goods, LED lights, fans, wires and UPS batteries at fair prices.',
    address: 'Karkhana Bazar, Vehari', location: point(30.0482, 72.3541), timings: week('09:00', '21:00', 'sun'),
    phone: nextPhone(), whatsapp: nextPhone(), photos: [await copyPhoto(TILES, 'electrician2.jpg', 'shops')],
    promotions: [{ title: '10% off on all LED bulbs this week', endDate: new Date(Date.now() + 6 * DAY) }],
    status: SHOP_STATUS.APPROVED,
  });
  const madinaItems = [
    ['LED bulb 12W', CATALOGUE_ITEM_TYPE.PRODUCT, 350], ['Ceiling fan (Pak Fan)', CATALOGUE_ITEM_TYPE.PRODUCT, 9500],
    ['Copper wire 7/29 (coil)', CATALOGUE_ITEM_TYPE.PRODUCT, 6800], ['UPS battery 100Ah', CATALOGUE_ITEM_TYPE.PRODUCT, 32000],
    ['Fan installation', CATALOGUE_ITEM_TYPE.SERVICE, 500],
  ];
  for (const [name, type, price] of madinaItems) await CatalogueItem.create({ shopId: madina._id, name, type, price });

  const grocery = await Shop.create({
    ownerId: owner.alrehman._id, categoryId: categories.Grocery._id, name: 'Al-Rehman General Store',
    description: 'Daily grocery, flour, rice, pulses and household items. Home delivery in Block C.',
    address: 'Block C Market, Vehari', location: point(30.0458, 72.3512), timings: week('08:00', '23:00'),
    phone: nextPhone(), whatsapp: nextPhone(), status: SHOP_STATUS.APPROVED,
  });
  const groceryItems = [['Atta 10 kg', 1450], ['Basmati rice 5 kg', 2100], ['Daal chana 1 kg', 320], ['Cooking oil 5 L', 2650]];
  for (const [name, price] of groceryItems) await CatalogueItem.create({ shopId: grocery._id, name, type: CATALOGUE_ITEM_TYPE.PRODUCT, price });

  await Shop.create({
    ownerId: owner.city._id, categoryId: categories.Pharmacy._id, name: 'City Pharmacy',
    description: 'Medicines and first aid. Open late.', address: 'Hospital Road, Vehari',
    location: point(30.0419, 72.3455), timings: week('09:00', '23:00'), phone: nextPhone(), status: SHOP_STATUS.PENDING,
  });

  const shopReviews = [
    [cust.usman, madina, 5, 'Genuine products and good prices.', 'Shukriya, come again!'],
    [cust.nadia, madina, 4, 'Helpful owner, sometimes busy.'],
    [cust.ayesha, grocery, 5, 'Fresh items and quick home delivery.'],
  ];
  for (const [c, shop, rating, comment, reply] of shopReviews) {
    const review = await Review.create({ reviewerId: c._id, targetType: REVIEW_TARGET.SHOP, shopId: shop._id, rating, comment, reply: reply ? { text: reply, at: ago(2) } : undefined });
    await refreshRating(review);
  }

  // ---- moderation queue ----
  const badReview = await Review.findOne({ providerId: prov.asif._id, rating: 4 }).lean();
  await Report.create({
    reporterId: prov.asif._id, targetType: REPORT_TARGET.REVIEW, targetId: badReview._id, ownerId: cust.bilal._id,
    reason: 'Not true', details: 'I came on the agreed time. The customer was not at home.',
  });

  console.log(`Created demo data: 1 admin, ${CUSTOMERS.length} customers, ${PROVIDERS.length + 2} providers, 3 shops, ${done.length + 3} jobs.`);
  console.log(`All demo accounts use the password ${PASSWORD} (emails: demo.<name>@example.com, e.g. demo.usman@example.com, demo.asif@example.com, demo.admin@example.com).`);
});
