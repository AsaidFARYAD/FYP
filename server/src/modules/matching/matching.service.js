// MatchingService of Figure 4.10 (FR-2.2, FR-6.1 to FR-6.4, FR-6.7, SDD 4.4.2, D-54 to D-56).
//
// Category suggestion: the job text goes to the AI service, which returns the top
// three categories with confidence. Names are turned into active categories here.
//
// Recommendation is split in two (SDD 4.4.2):
//   1. eligibility, decided here with MongoDB: who MAY be recommended;
//   2. scoring, done by the AI service with Equation 2.1: how WELL each one fits.
// If the AI service fails or takes more than 3 seconds, the same candidates are
// sorted by Bayesian rating, then distance (FR-6.7).
import mongoose from 'mongoose';
import { Category, JobRequest, ProviderProfile, Setting } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { publicUrl } from '../../utils/fileStorage.js';
import { COLLECTIONS } from '../../constants/collections.js';
import {
  ACCOUNT_STATUS, AVAILABILITY, CATEGORY_TYPE, JOB_STATUS, MAX_SERVICE_RADIUS_KM, VERIFICATION_STATUS,
} from '../../constants/enums.js';
import { isJobOwner } from '../../policies/jobPolicy.js';
import { callAi } from './aiClient.js';
import { BAYES_PRIOR_COUNT, bayesianRating, platformMeanRating } from './rating.js';

const MAX_RECOMMENDED = 10; // D-54
const MAX_RANKED_CANDIDATES = 500; // PER-2, D-77: the nearest 500 eligible providers are ranked
const DEFAULTS = { weights: { w1: 0.35, w2: 0.25, w3: 0.2, w4: 0.1, w5: 0.1 }, confidenceThreshold: 0.6, dMaxKm: 10 };

async function aiSettings() {
  const s = await Setting.findOne().select('weights confidenceThreshold dMaxKm').lean();
  const w = s?.weights ?? DEFAULTS.weights;
  return {
    weights: { w1: w.w1, w2: w.w2, w3: w.w3, w4: w.w4, w5: w.w5 },
    confidenceThreshold: s?.confidenceThreshold ?? DEFAULTS.confidenceThreshold,
    dMaxKm: s?.dMaxKm ?? DEFAULTS.dMaxKm,
  };
}

// ---------- Category suggestion (FR-6.1, FR-6.2) ----------

// POST /api/jobs/predict. 503 when the AI service cannot answer (D-55).
export async function predictCategories(text) {
  let answer;
  try {
    answer = await callAi('/predict-category', { text });
    if (!Array.isArray(answer?.predictions)) throw new Error('unexpected answer');
  } catch {
    throw ApiError.unavailable('Suggestions are not available right now. Please choose the service yourself.');
  }
  const names = answer.predictions.map((p) => String(p.category));
  const categories = await Category.find({ name: { $in: names }, isActive: true, type: CATEGORY_TYPE.SERVICE })
    .select('name nameUrdu').lean();
  const byName = new Map(categories.map((c) => [c.name, c]));
  // Categories the model knows but the admin has since switched off are left out (D-53).
  const predictions = answer.predictions
    .filter((p) => byName.has(p.category))
    .map((p) => {
      const c = byName.get(p.category);
      return { categoryId: String(c._id), name: c.name, nameUrdu: c.nameUrdu ?? '', confidence: Number(p.confidence) };
    });
  const { confidenceThreshold } = await aiSettings();
  return {
    predictions,
    threshold: confidenceThreshold,
    // At or above the threshold the best one is pre-selected; below it the user chooses (FR-6.2).
    confident: predictions.length > 0 && predictions[0].confidence >= confidenceThreshold,
  };
}

// Search keywords (FR-2.2, D-56): the category the text clearly means, or null.
// Never throws: search keeps working with the text match if the AI is down.
export async function confidentCategoryId(text) {
  try {
    const { predictions, confident } = await predictCategories(text);
    return confident ? predictions[0].categoryId : null;
  } catch {
    return null;
  }
}

// ---------- Recommendation (FR-6.3, FR-6.4, FR-6.7) ----------

// Step 1, eligibility (D-54): verified, active account, Available or Busy, offering
// the job's service or a related one, and the job inside the provider's own radius (BR-8).
export async function eligibleCandidates(job) {
  const category = await Category.findById(job.categoryId).select('relatedIds').lean();
  const serviceIds = [job.categoryId, ...(category?.relatedIds ?? [])].map((id) => new mongoose.Types.ObjectId(String(id)));
  const rows = await ProviderProfile.aggregate([
    {
      $geoNear: {
        near: job.location,
        key: 'serviceLocation',
        distanceField: 'distanceM',
        maxDistance: MAX_SERVICE_RADIUS_KM * 1000,
        query: {
          categoryIds: { $in: serviceIds },
          'verification.status': VERIFICATION_STATUS.VERIFIED,
          availability: { $in: [AVAILABILITY.AVAILABLE, AVAILABILITY.BUSY] },
        },
        spherical: true,
      },
    },
    { $match: { $expr: { $lte: ['$distanceM', { $multiply: ['$serviceRadiusKm', 1000] }] } } },
    { $lookup: { from: COLLECTIONS.USERS, localField: 'userId', foreignField: '_id', as: 'user' } },
    { $unwind: '$user' },
    { $match: { 'user.status': ACCOUNT_STATUS.ACTIVE, userId: { $ne: job.customerId } } },
    // $geoNear sorts nearest first; the AI service ranks at most 500 (PER-2, D-77).
    { $limit: MAX_RANKED_CANDIDATES },
  ]);
  const jobService = String(job.categoryId);
  return rows.map((p) => ({
    profile: p,
    id: String(p._id),
    skillMatch: p.categoryIds.some((id) => String(id) === jobService) ? 1 : 0.5,
    distanceKm: p.distanceM / 1000,
    reliability: p.acceptedJobs > 0 ? p.completedJobs / p.acceptedJobs : 0, // BR-4
  }));
}

// Step 2a: the AI service scores and explains (Equation 2.1, AI-3, AI-4).
async function rankWithAi(candidates, settings, mean) {
  const answer = await callAi('/recommend', {
    weights: settings.weights,
    dMaxKm: settings.dMaxKm,
    meanRating: mean,
    priorCount: BAYES_PRIOR_COUNT,
    candidates: candidates.map((c) => ({
      id: c.id,
      skillMatch: c.skillMatch,
      distanceKm: c.distanceKm,
      ratingAvg: c.profile.ratingAvg,
      ratingCount: c.profile.ratingCount,
      reliability: c.reliability,
      availability: c.profile.availability,
    })),
  });
  const byId = new Map(candidates.map((c) => [c.id, c]));
  if (!Array.isArray(answer?.ranked) || answer.ranked.some((r) => !byId.has(r.id))) {
    throw new Error('unexpected answer');
  }
  return answer.ranked.map((r) => ({ candidate: byId.get(r.id), reasons: r.reasons ?? [], reason: r.reason ?? '' }));
}

// Step 2b, the fallback (FR-6.7): Bayesian rating, then distance. Its reason is the
// rating (once there are reviews) and the distance.
export function fallbackSort(candidates, mean) {
  const sorted = [...candidates].sort((a, b) =>
    bayesianRating(b.profile.ratingAvg, b.profile.ratingCount, mean)
      - bayesianRating(a.profile.ratingAvg, a.profile.ratingCount, mean)
    || a.distanceKm - b.distanceKm);
  return sorted.map((c) => {
    const reasons = [];
    if (c.profile.ratingCount > 0) reasons.push({ factor: 'rating', value: Math.round(c.profile.ratingAvg * 10) / 10 });
    reasons.push({ factor: 'distance', value: Math.round(c.distanceKm * 10) / 10 });
    const words = { rating: (v) => `${v} rating`, distance: (v) => `${v} km away` };
    return { candidate: c, reasons, reason: reasons.map((r) => words[r.factor](r.value)).join(', ') };
  });
}

// What the job owner sees of a recommended provider: the public profile facts, no
// phone or email (FR-3.6, SEC-6).
function toCard({ candidate: c, reasons, reason }) {
  const p = c.profile;
  return {
    profileId: c.id,
    name: p.user.name,
    profilePhoto: publicUrl(p.profilePhoto),
    ratingAvg: p.ratingAvg,
    ratingCount: p.ratingCount,
    completedJobs: p.completedJobs,
    visitCharge: p.visitCharge ?? null,
    availability: p.availability,
    verified: true,
    distanceKm: Math.round(c.distanceKm * 10) / 10,
    relatedService: c.skillMatch < 1,
    reasons,
    reason,
  };
}

export async function recommendForJob(job) {
  const candidates = await eligibleCandidates(job);
  if (candidates.length === 0) return { rankedBy: null, providers: [] }; // UC-06 5a
  const [settings, mean] = await Promise.all([aiSettings(), platformMeanRating()]);
  let ranked;
  let rankedBy = 'ai';
  try {
    ranked = await rankWithAi(candidates, settings, mean);
  } catch {
    ranked = fallbackSort(candidates, mean);
    rankedBy = 'fallback';
  }
  return { rankedBy, providers: ranked.slice(0, MAX_RECOMMENDED).map(toCard) };
}

// GET /api/jobs/:id/recommendations: the job owner, while the job is Open (D-54).
export async function recommendationsFor(customerId, jobId) {
  const job = await JobRequest.findById(jobId).select('customerId categoryId location status isHidden').lean();
  if (!job || !isJobOwner(job, customerId)) throw ApiError.notFound('Job not found.');
  if (job.status !== JOB_STATUS.OPEN) throw ApiError.conflict('Recommendations are shown only while the job is open.');
  if (job.isHidden) throw ApiError.conflict('This job was hidden by the administrator.'); // D-70
  return recommendForJob(job);
}
