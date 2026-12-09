// Job requests: posting, the member's own list, one job's details, and the
// provider's list of matching jobs (FR-3.1, FR-3.5, FR-3.6, FR-3.8, FR-4.1, FR-4.2).
import mongoose from 'mongoose';
import { JobRequest, Offer, Category, ProviderProfile, User, TrainingSample } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { toGeoPoint, fromGeoPoint, distanceKm } from '../../utils/geo.js';
import { saveImage, publicUrl } from '../../utils/fileStorage.js';
import { COLLECTIONS } from '../../constants/collections.js';
import {
  ACCOUNT_STATUS, CATEGORY_TYPE, JOB_STATUS, JOB_VISIBILITY, MAX_SERVICE_RADIUS_KM, NOTIFICATION_TYPE, ROLES, SAMPLE_SOURCE,
  VERIFICATION_STATUS,
} from '../../constants/enums.js';
import { isJobOwner, isJobParty, isDirectProvider } from '../../policies/jobPolicy.js';
import { historyEntry, jobSettings } from './jobRules.js';
import { notify } from '../notifications/notifications.service.js';
import { unreadCount } from '../messages/messages.service.js';
import { recommendForJob } from '../matching/matching.service.js';

const MATCHING_LIST_SIZE = 50;
const { ObjectId } = mongoose.Types;

// Phone numbers are shared only between the two parties of a hired job (FR-3.6).
const PHONE_SHARED_IN = [JOB_STATUS.ASSIGNED, JOB_STATUS.IN_PROGRESS, JOB_STATUS.COMPLETED];

const categoryView = (c) => (c?._id ? { id: String(c._id), name: c.name, nameUrdu: c.nameUrdu ?? '' } : null);

// What a viewer may see of a job. Address, exact location, history and contact
// details are only for the job's parties; a provider who is deciding whether to
// send an offer sees the work, the budget and how far away it is.
export function toJobView(job, viewerId, { customer, provider, directProvider, offerCount, distance } = {}) {
  const owner = isJobOwner(job, viewerId);
  const party = isJobParty(job, viewerId);
  const phoneShared = party && PHONE_SHARED_IN.includes(job.status);

  const view = {
    id: String(job._id),
    category: categoryView(job.categoryId),
    description: job.description,
    photos: (job.photos ?? []).map(publicUrl),
    preferredAt: job.preferredAt ?? null,
    budgetMin: job.budgetMin ?? null,
    budgetMax: job.budgetMax ?? null,
    visibility: job.visibility,
    status: job.status,
    createdAt: job.createdAt,
    expiresAt: job.expiresAt ?? null,
    isOwner: owner,
    ...(distance != null && { distanceKm: distance }),
    customer: customer ? { name: customer.name, area: customer.area, ...(phoneShared && { phone: customer.phone }) } : null,
  };

  if (party) {
    Object.assign(view, {
      address: job.address ?? '',
      location: fromGeoPoint(job.location),
      finalPrice: job.finalPrice ?? null,
      completedAt: job.completedAt ?? null,
      confirmedAt: job.confirmedAt ?? null,
      cancellation: job.cancellation?.reason
        ? { reason: job.cancellation.reason, by: String(job.cancellation.by) === String(job.customerId) ? 'customer' : 'provider' }
        : null,
      statusHistory: (job.statusHistory ?? []).map((h) => ({
        status: h.status, reason: h.reason ?? '', at: h.at,
        by: !h.by ? 'system' : String(h.by) === String(job.customerId) ? 'customer' : 'provider',
      })),
      hidden: Boolean(job.isHidden), // hidden by the administrator (D-70)
      hiredBy: job.assignedProviderId ? (job.acceptedOfferId ? 'offer' : 'direct') : null, // D-40
      provider: provider ? {
        profileId: provider.profileId ?? null, name: provider.name, ...(phoneShared && { phone: provider.phone }),
      } : null,
    });
  }
  if (owner) view.offerCount = offerCount ?? 0;

  // A pending direct request (FR-3.4) is shown to the customer and to that provider.
  if (job.directProviderId && (owner || isDirectProvider(job, viewerId))) {
    view.directRequest = {
      requestedAt: job.directRequestedAt,
      providerName: directProvider?.name ?? null,
      profileId: directProvider?.profileId ?? null,
    };
  }
  return view;
}

// Name, area, phone and profile id of some accounts, by id.
async function peopleById(ids) {
  const unique = [...new Set(ids.filter(Boolean).map(String))];
  if (unique.length === 0) return new Map();
  const [users, profiles] = await Promise.all([
    User.find({ _id: { $in: unique } }).select('name area phone').lean(),
    ProviderProfile.find({ userId: { $in: unique } }).select('userId').lean(),
  ]);
  const profileOf = new Map(profiles.map((p) => [String(p.userId), String(p._id)]));
  return new Map(users.map((u) => [String(u._id), { ...u, profileId: profileOf.get(String(u._id)) }]));
}

async function viewsFor(jobs, viewerId, extra = () => ({})) {
  const people = await peopleById(jobs.flatMap((j) => [j.customerId, j.assignedProviderId, j.directProviderId]));
  return jobs.map((job) => toJobView(job, viewerId, {
    customer: people.get(String(job.customerId)),
    provider: people.get(String(job.assignedProviderId)),
    directProvider: people.get(String(job.directProviderId)),
    ...extra(job),
  }));
}

// Verified, active providers who offer this service and whose own service radius
// reaches the job (FR-8.1 "matching jobs", BR-1, BR-8).
export async function matchingProviderIds(job) {
  const rows = await ProviderProfile.aggregate([
    {
      $geoNear: {
        near: job.location,
        key: 'serviceLocation',
        distanceField: 'distanceM',
        maxDistance: MAX_SERVICE_RADIUS_KM * 1000,
        query: { categoryIds: job.categoryId, 'verification.status': VERIFICATION_STATUS.VERIFIED },
        spherical: true,
      },
    },
    { $match: { $expr: { $lte: ['$distanceM', { $multiply: ['$serviceRadiusKm', 1000] }] } } },
    { $lookup: { from: COLLECTIONS.USERS, localField: 'userId', foreignField: '_id', as: 'user' } },
    { $match: { 'user.status': ACCOUNT_STATUS.ACTIVE, userId: { $ne: job.customerId } } },
    { $project: { userId: 1 } },
  ]);
  return rows.map((r) => r.userId);
}

export async function notifyMatchingProviders(job) {
  const providerIds = await matchingProviderIds(job);
  await notify(providerIds, {
    type: NOTIFICATION_TYPE.JOB_MATCH,
    title: 'New job near you',
    message: job.description.slice(0, 120),
    link: `/provider/jobs/${job._id}`,
  });
}

// POST /api/jobs (FR-3.1). Photos are optional, at most 3.
export async function createJob(customerId, data, photos = []) {
  const category = await Category.findOne({
    _id: data.categoryId, isActive: true, type: CATEGORY_TYPE.SERVICE,
  }).select('_id').lean();
  if (!category) throw ApiError.badRequest('Choose an available service.', { categoryId: 'Unknown service.' });

  const { jobExpiryDays } = await jobSettings();
  const savedPhotos = [];
  for (const photo of photos) savedPhotos.push(await saveImage(photo, { folder: 'jobs' }));

  const job = await JobRequest.create({
    customerId,
    categoryId: category._id,
    description: data.description,
    photos: savedPhotos,
    location: toGeoPoint({ lat: data.lat, lng: data.lng }),
    address: data.address || undefined,
    preferredAt: data.preferredAt || undefined,
    budgetMin: data.budgetMin,
    budgetMax: data.budgetMax,
    visibility: data.visibility ?? JOB_VISIBILITY.PUBLIC,
    statusHistory: [historyEntry(JOB_STATUS.OPEN, customerId)],
    expiresAt: new Date(Date.now() + jobExpiryDays * 24 * 60 * 60 * 1000), // BR-5
  });

  // The description with the category the user confirmed becomes a new training
  // sample (FR-6.5, Fig. 4.12 message 10). Language is left empty (D-55).
  await TrainingSample.create({ text: job.description, categoryId: job.categoryId, source: SAMPLE_SOURCE.USER });

  // A public job is announced to matching providers (Figure 4.15 "entry / notify
  // matching providers"). A direct job is seen only by the chosen provider (FR-3.4).
  if (job.visibility === JOB_VISIBILITY.PUBLIC) await notifyMatchingProviders(job);

  // Fig. 4.12 message 18: the new job and the recommended providers (FR-6.3, FR-6.4).
  return { job: await getJob(job._id, customerId), recommended: await recommendForJob(job) };
}

// GET /api/jobs for a user: their own job requests, newest first (FR-3.8).
async function listCustomerJobs(customerId) {
  const jobs = await JobRequest.find({ customerId }).sort({ createdAt: -1 })
    .populate('categoryId', 'name nameUrdu').lean();
  const counts = await Offer.aggregate([
    { $match: { jobId: { $in: jobs.map((j) => j._id) } } },
    { $group: { _id: '$jobId', n: { $sum: 1 } } },
  ]);
  const countOf = new Map(counts.map((c) => [String(c._id), c.n]));
  return { jobs: await viewsFor(jobs, customerId, (job) => ({ offerCount: countOf.get(String(job._id)) ?? 0 })) };
}

// GET /api/jobs for a provider (FR-4.2): direct requests waiting for an answer,
// the offers they sent, and the jobs they were hired for.
async function listProviderJobs(providerId) {
  const [directJobs, hiredJobs, offers] = await Promise.all([
    JobRequest.find({ directProviderId: providerId, status: JOB_STATUS.OPEN })
      .sort({ directRequestedAt: -1 }).populate('categoryId', 'name nameUrdu').lean(),
    JobRequest.find({ assignedProviderId: providerId }).sort({ updatedAt: -1 })
      .populate('categoryId', 'name nameUrdu').lean(),
    Offer.find({ providerId }).sort({ updatedAt: -1 }).lean(),
  ]);
  const offerJobs = await JobRequest.find({ _id: { $in: offers.map((o) => o.jobId) } })
    .populate('categoryId', 'name nameUrdu').lean();
  const offerJobViews = new Map((await viewsFor(offerJobs, providerId)).map((v) => [v.id, v]));

  return {
    directRequests: await viewsFor(directJobs, providerId),
    jobs: await viewsFor(hiredJobs, providerId),
    offers: offers
      .filter((o) => offerJobViews.has(String(o.jobId)))
      .map((o) => ({ ...offerView(o), job: offerJobViews.get(String(o.jobId)) })),
  };
}

export const listMyJobs = (user) =>
  (user.role === ROLES.PROVIDER ? listProviderJobs(user.id) : listCustomerJobs(user.id));

export function offerView(offer) {
  return {
    id: String(offer._id),
    jobId: String(offer.jobId),
    price: offer.price,
    estimatedTime: offer.estimatedTime,
    message: offer.message ?? '',
    status: offer.status,
    createdAt: offer.createdAt,
    updatedAt: offer.updatedAt,
  };
}

// Loads a job the viewer may see, or answers 404 so that the existence of other
// people's jobs is not revealed.
export async function findViewableJob(jobId, viewerId) {
  const job = await JobRequest.findById(jobId).populate('categoryId', 'name nameUrdu').lean();
  if (!job) throw ApiError.notFound('Job not found.');
  if (isJobParty(job, viewerId) || isDirectProvider(job, viewerId)) return job;

  // Providers may read an open public job to decide on an offer (FR-4.1), and keep
  // seeing a job they sent an offer on (FR-4.2).
  const viewer = await User.findById(viewerId).select('role').lean();
  if (viewer?.role === ROLES.PROVIDER) {
    if (job.status === JOB_STATUS.OPEN && job.visibility === JOB_VISIBILITY.PUBLIC && !job.isHidden) return job;
    if (await Offer.exists({ jobId: job._id, providerId: viewerId })) return job;
  }
  throw ApiError.notFound('Job not found.');
}

// GET /api/jobs/:id
export async function getJob(jobId, viewerId) {
  const job = await findViewableJob(jobId, viewerId);
  const offerCount = isJobOwner(job, viewerId) ? await Offer.countDocuments({ jobId: job._id }) : undefined;
  let distance;
  if (!isJobOwner(job, viewerId)) {
    const profile = await ProviderProfile.findOne({ userId: viewerId }).select('serviceLocation').lean();
    distance = distanceKm(profile?.serviceLocation, job.location) ?? undefined;
  }
  const [view] = await viewsFor([job], viewerId, () => ({ offerCount, distance }));
  // FR-8.3: after hiring, the two parties see how many messages they have not read.
  if (job.assignedProviderId && isJobParty(job, viewerId)) view.unreadMessages = await unreadCount(viewerId, job._id);
  return view;
}

// GET /api/jobs/matching (FR-4.1): open public jobs in the provider's services and
// inside their own service radius, newest first.
export async function matchingJobs(providerId) {
  const profile = await ProviderProfile.findOne({ userId: providerId })
    .select('categoryIds serviceLocation serviceRadiusKm verification.status').lean();
  const verified = profile?.verification?.status === VERIFICATION_STATUS.VERIFIED;
  if (!profile?.serviceLocation) return { jobs: [], profileComplete: false, verified };

  const jobs = await JobRequest.aggregate([
    {
      $geoNear: {
        near: profile.serviceLocation,
        key: 'location',
        distanceField: 'distanceM',
        maxDistance: profile.serviceRadiusKm * 1000,
        query: {
          status: JOB_STATUS.OPEN,
          visibility: JOB_VISIBILITY.PUBLIC,
          categoryId: { $in: profile.categoryIds.map((id) => new ObjectId(String(id))) },
          customerId: { $ne: new ObjectId(String(providerId)) },
          expiresAt: { $gt: new Date() },
          isHidden: { $ne: true }, // D-70
        },
        spherical: true,
      },
    },
    { $sort: { createdAt: -1 } },
    { $limit: MATCHING_LIST_SIZE },
    { $lookup: { from: COLLECTIONS.CATEGORIES, localField: 'categoryId', foreignField: '_id', as: 'categoryId' } },
    { $unwind: '$categoryId' },
  ]);
  const myOffers = await Offer.find({ providerId, jobId: { $in: jobs.map((j) => j._id) } }).lean();
  const offerOf = new Map(myOffers.map((o) => [String(o.jobId), offerView(o)]));

  const views = await viewsFor(jobs, providerId, (job) => ({ distance: Math.round(job.distanceM / 100) / 10 }));
  return {
    profileComplete: true,
    verified,
    jobs: views.map((v) => ({ ...v, myOffer: offerOf.get(v.id) ?? null })),
  };
}
