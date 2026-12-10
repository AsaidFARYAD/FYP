// Provider profile rules (FR-1.7, SDD Table 4.4).
// D-29: the profile is created on the provider's first save, not at registration.
// A provider appears in search only after choosing a service location.
import { ProviderProfile, Category, User } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { toGeoPoint, fromGeoPoint } from '../../utils/geo.js';
import { saveImage, deleteImage, publicUrl } from '../../utils/fileStorage.js';
import { MAX_WORK_PHOTOS } from '../../constants/uploads.js';
import {
  ACCOUNT_STATUS, CATEGORY_TYPE, VERIFICATION_STATUS, SERVICE_REQUEST_STATUS, NOTIFICATION_TYPE, ROLES,
} from '../../constants/enums.js';
import { escapeRegex } from '../../utils/geo.js';
import { notify } from '../notifications/notifications.service.js';

const DEFAULT_RADIUS_KM = 10; // BR-8

// The fields shown for a profile. CNIC paths are never included (SEC-5).
function toProfileView(profile, user) {
  return {
    id: String(profile._id),
    name: user?.name,
    area: user?.area,
    categories: (profile.categoryIds ?? []).map((c) => ({ id: String(c._id), name: c.name, nameUrdu: c.nameUrdu })),
    skills: profile.skills ?? [],
    experienceYears: profile.experienceYears ?? null,
    bio: profile.bio ?? '',
    workingHours: profile.workingHours ?? '',
    serviceLocation: fromGeoPoint(profile.serviceLocation),
    serviceRadiusKm: profile.serviceRadiusKm,
    visitCharge: profile.visitCharge ?? null,
    profilePhoto: publicUrl(profile.profilePhoto),
    workPhotos: (profile.workPhotos ?? []).map(publicUrl),
    availability: profile.availability,
    verified: profile.verification?.status === VERIFICATION_STATUS.VERIFIED,
    ratingAvg: profile.ratingAvg,
    ratingCount: profile.ratingCount,
    completedJobs: profile.completedJobs,
  };
}

// Every chosen service must exist, be active and be a service category (not a shop one).
async function assertServiceCategories(categoryIds) {
  const unique = [...new Set(categoryIds.map(String))];
  const count = await Category.countDocuments({
    _id: { $in: unique }, isActive: true, type: CATEGORY_TYPE.SERVICE,
  });
  if (count !== unique.length) {
    throw ApiError.badRequest('A chosen service is not available.', { categoryIds: 'Unknown service.' });
  }
  return unique;
}

// GET /api/providers/me. Returns null until the first save (D-29).
export async function getOwnProfile(userId) {
  const profile = await ProviderProfile.findOne({ userId }).populate('categoryIds', 'name nameUrdu').lean();
  if (!profile) return null;
  const user = await User.findById(userId).select('name area').lean();
  return {
    ...toProfileView(profile, user),
    // Only the owner sees the verification state and the admin's note.
    verification: { status: profile.verification?.status, note: profile.verification?.note ?? '' },
    // The owner's request for a service that is not listed (D-82), or null.
    serviceRequest: profile.serviceRequest
      ? { name: profile.serviceRequest.name, status: profile.serviceRequest.status, note: profile.serviceRequest.note ?? '' }
      : null,
  };
}

// A requested service that is not listed (D-82). Decides what happens to the request:
//   undefined: keep it as it is;  '': withdraw a waiting request;
//   a new name: a new waiting request, and the administrators are told.
// A provider needs at least one listed service OR a waiting request.
async function planServiceRequest(userId, requestedService, categoryCount) {
  const current = (await ProviderProfile.findOne({ userId }).select('serviceRequest').lean())?.serviceRequest;
  const waiting = current?.status === SERVICE_REQUEST_STATUS.PENDING ? current : null;
  let plan = 'keep';
  if (requestedService === '' && waiting) plan = 'withdraw';
  else if (requestedService && requestedService !== waiting?.name) plan = 'new';

  if (plan === 'new') {
    const existing = await Category.findOne({
      type: CATEGORY_TYPE.SERVICE, isActive: true,
      $or: [{ name: new RegExp(`^${escapeRegex(requestedService)}$`, 'i') }, { nameUrdu: requestedService }],
    }).select('name').lean();
    if (existing) {
      throw ApiError.badRequest('This service is already in the list.', { requestedService: `Choose "${existing.name}" from the list instead.` });
    }
    if (categoryCount >= 5) {
      throw ApiError.badRequest('You already offer 5 services.', { requestedService: 'Remove a service first; at most 5 are allowed.' });
    }
  }
  const willWait = plan === 'new' || (plan === 'keep' && waiting);
  if (categoryCount === 0 && !willWait) {
    throw ApiError.badRequest('Choose 1 to 5 services you offer.', {
      categoryIds: 'Choose at least one service, or request yours if it is not in the list.',
    });
  }
  return plan;
}

// Tells every active administrator about a new service request (D-82).
async function notifyAdminsOfRequest(userId, name) {
  const [admins, provider] = await Promise.all([
    User.find({ role: ROLES.ADMIN, status: ACCOUNT_STATUS.ACTIVE }).distinct('_id'),
    User.findById(userId).select('name').lean(),
  ]);
  await notify(admins, {
    type: NOTIFICATION_TYPE.SERVICE_REQUEST,
    title: 'New service requested',
    message: `${provider?.name ?? 'A provider'} asked for a service that is not listed: "${name}".`,
    link: '/admin/categories',
  });
}

// PUT /api/providers/me: creates the profile on first save, replaces the editable
// fields afterwards. A field left out of the form is cleared.
export async function saveOwnProfile(userId, data) {
  const requestPlan = await planServiceRequest(userId, data.requestedService, data.categoryIds.length);
  const set = {
    categoryIds: data.categoryIds.length ? await assertServiceCategories(data.categoryIds) : [],
    skills: data.skills ?? [],
    serviceRadiusKm: data.serviceRadiusKm ?? DEFAULT_RADIUS_KM,
  };
  const unset = {};
  for (const field of ['experienceYears', 'bio', 'workingHours', 'visitCharge']) {
    if (data[field] === undefined || data[field] === '') unset[field] = 1;
    else set[field] = data[field];
  }
  if (data.serviceLocation) set.serviceLocation = toGeoPoint(data.serviceLocation);
  else unset.serviceLocation = 1;
  if (requestPlan === 'new') set.serviceRequest = { name: data.requestedService, status: SERVICE_REQUEST_STATUS.PENDING, requestedAt: new Date() };
  if (requestPlan === 'withdraw') unset.serviceRequest = 1;

  await ProviderProfile.findOneAndUpdate(
    { userId },
    { $set: set, ...(Object.keys(unset).length && { $unset: unset }) },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  if (requestPlan === 'new') await notifyAdminsOfRequest(userId, data.requestedService);
  return getOwnProfile(userId);
}

// GET /api/providers/:id: the public profile opened from search (FR-2.5).
// Profiles of deactivated, suspended or blocked accounts are not shown.
export async function getPublicProfile(profileId) {
  const profile = await ProviderProfile.findById(profileId).populate('categoryIds', 'name nameUrdu').lean();
  if (!profile) throw ApiError.notFound('Provider not found.');
  const user = await User.findById(profile.userId).select('name area status').lean();
  if (!user || user.status !== ACCOUNT_STATUS.ACTIVE) throw ApiError.notFound('Provider not found.');
  return toProfileView(profile, user);
}

// ---- Photos and CNIC images (FR-1.7, FR-1.8, SEC-5, D-33) ----

// Uploads need a saved profile first (D-29).
async function findOwnProfile(userId, select = '') {
  const profile = await ProviderProfile.findOne({ userId }).select(select);
  if (!profile) throw ApiError.conflict('Save your profile first.', { profile: 'Save your profile first.' });
  return profile;
}

// PATCH /api/providers/me/availability: Available, Busy or Off (FR-4.4, D-57).
// Used by the matching score (Ap) and the search filter; Off providers are not recommended.
export async function setAvailability(userId, availability) {
  const profile = await findOwnProfile(userId);
  profile.availability = availability;
  await profile.save();
  return getOwnProfile(userId);
}

// POST /api/providers/me/photo: sets or replaces the profile photo.
export async function setProfilePhoto(userId, file) {
  const profile = await findOwnProfile(userId);
  const oldPhoto = profile.profilePhoto;
  profile.profilePhoto = await saveImage(file, { folder: 'providers' });
  await profile.save();
  await deleteImage(oldPhoto);
  return getOwnProfile(userId);
}

// POST /api/providers/me/work-photos: adds photos, at most 6 in total (FR-1.7).
export async function addWorkPhotos(userId, files) {
  const profile = await findOwnProfile(userId);
  if (profile.workPhotos.length + files.length > MAX_WORK_PHOTOS) {
    throw ApiError.badRequest(`You can have at most ${MAX_WORK_PHOTOS} work photos.`, { workPhotos: `At most ${MAX_WORK_PHOTOS} work photos.` });
  }
  for (const file of files) {
    profile.workPhotos.push(await saveImage(file, { folder: 'providers' }));
  }
  await profile.save();
  return getOwnProfile(userId);
}

// DELETE /api/providers/me/work-photos/:fileName
export async function removeWorkPhoto(userId, fileName) {
  const profile = await findOwnProfile(userId);
  const stored = profile.workPhotos.find((p) => p === `providers/${fileName}`);
  if (!stored) throw ApiError.notFound('Photo not found.');
  profile.workPhotos.pull(stored);
  await profile.save();
  await deleteImage(stored);
  return getOwnProfile(userId);
}

// POST /api/providers/me/verification (Figure 4.14, Figure 4.16):
// saves both CNIC images in private storage and moves the profile to Pending.
// Allowed from Unverified, or from Rejected to send clearer images.
export async function requestVerification(userId, { cnicFront, cnicBack }) {
  const profile = await findOwnProfile(userId, '+verification.cnicFront +verification.cnicBack');
  const { status } = profile.verification;
  if (status === VERIFICATION_STATUS.PENDING) throw ApiError.conflict('Your verification is already waiting for the administrator.');
  if (status === VERIFICATION_STATUS.VERIFIED) throw ApiError.conflict('You are already verified.');

  const old = [profile.verification.cnicFront, profile.verification.cnicBack];
  const front = await saveImage(cnicFront, { folder: 'cnic', isPrivate: true });
  const back = await saveImage(cnicBack, { folder: 'cnic', isPrivate: true });

  // Conditional update: two requests at the same moment cannot both succeed.
  const updated = await ProviderProfile.updateOne(
    { _id: profile._id, 'verification.status': status },
    {
      $set: { 'verification.status': VERIFICATION_STATUS.PENDING, 'verification.cnicFront': front, 'verification.cnicBack': back },
      $unset: { 'verification.note': 1, 'verification.reviewedBy': 1, 'verification.reviewedAt': 1 },
    }
  );
  if (updated.modifiedCount === 0) {
    await Promise.all([front, back].map((f) => deleteImage(f, { isPrivate: true })));
    throw ApiError.conflict('Your verification is already waiting for the administrator.');
  }
  await Promise.all(old.map((f) => deleteImage(f, { isPrivate: true })));
  return { status: VERIFICATION_STATUS.PENDING };
}
