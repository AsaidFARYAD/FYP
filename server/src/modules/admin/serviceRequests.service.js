// Service requests (D-82): a provider asks for a service that is not in the list, and the
// administrator decides. This extends category management (FR-9.4). Requests live on the
// provider profile, so no new collection is needed (the SDD has 15).
//   add      create the service as a new category and give it to the provider
//   existing the service is already listed under another name: give the provider that one
//   reject   not a real service, or not allowed: the provider is told why
import { ProviderProfile, User, Category } from '../../models/index.js';
import { CATEGORY_TYPE, NOTIFICATION_TYPE, SERVICE_REQUEST_STATUS } from '../../constants/enums.js';
import { ApiError } from '../../utils/ApiError.js';
import { notify } from '../notifications/notifications.service.js';
import { recordAdminAction } from '../audit/adminLog.service.js';
import * as categories from '../categories/categories.service.js';

const MAX_SERVICES = 5; // FR-1.7: a provider offers 1 to 5 services

// GET /api/admin/service-requests: waiting requests, oldest first.
export async function listServiceRequests() {
  const profiles = await ProviderProfile.find({ 'serviceRequest.status': SERVICE_REQUEST_STATUS.PENDING })
    .sort({ 'serviceRequest.requestedAt': 1 })
    .populate('categoryIds', 'name')
    .lean();
  const users = await User.find({ _id: { $in: profiles.map((p) => p.userId) } }).select('name email phone area').lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  return {
    requests: profiles.map((p) => {
      const u = byId.get(String(p.userId)) ?? {};
      return {
        profileId: String(p._id),
        requestedService: p.serviceRequest.name,
        requestedAt: p.serviceRequest.requestedAt,
        provider: { name: u.name, email: u.email, phone: u.phone, area: u.area },
        currentServices: (p.categoryIds ?? []).map((c) => c.name),
        skills: p.skills ?? [],
        bio: p.bio ?? '',
      };
    }),
  };
}

// PATCH /api/admin/service-requests/:id (the provider profile id).
export async function decideServiceRequest(adminId, profileId, { decision, name, nameUrdu, categoryId, note = '' }) {
  const profile = await ProviderProfile.findById(profileId).lean();
  if (!profile) throw ApiError.notFound('Provider not found.');
  if (profile.serviceRequest?.status !== SERVICE_REQUEST_STATUS.PENDING) {
    throw ApiError.conflict('This provider has no waiting service request.');
  }
  const requested = profile.serviceRequest.name;

  // Which category the provider gets, if any.
  let category = null;
  if (decision === 'add') {
    // categories.create checks the name is not taken and writes its own log entry.
    category = await categories.create(adminId, { name, ...(nameUrdu && { nameUrdu }), type: CATEGORY_TYPE.SERVICE });
  } else if (decision === 'existing') {
    category = await Category.findOne({ _id: categoryId, type: CATEGORY_TYPE.SERVICE, isActive: true }).lean();
    if (!category) throw ApiError.badRequest('Choose an active service.', { categoryId: 'Unknown service.' });
  }

  const approved = decision !== 'reject';
  const alreadyHas = approved && (profile.categoryIds ?? []).some((id) => String(id) === String(category._id));
  const canAdd = approved && !alreadyHas && (profile.categoryIds ?? []).length < MAX_SERVICES;
  // Only a waiting request is decided, so two admins cannot decide it twice.
  const updated = await ProviderProfile.findOneAndUpdate(
    { _id: profileId, 'serviceRequest.status': SERVICE_REQUEST_STATUS.PENDING },
    {
      $set: {
        'serviceRequest.status': approved ? SERVICE_REQUEST_STATUS.APPROVED : SERVICE_REQUEST_STATUS.REJECTED,
        'serviceRequest.note': note,
        'serviceRequest.reviewedBy': adminId,
        'serviceRequest.reviewedAt': new Date(),
        ...(approved && { 'serviceRequest.categoryId': category._id }),
      },
      ...(canAdd && { $addToSet: { categoryIds: category._id } }),
    },
    { new: true }
  ).lean();
  if (!updated) throw ApiError.conflict('This provider has no waiting service request.');

  let message;
  if (decision === 'add') message = `"${category.name}" is now a service on Community Hub and has been added to your profile.`;
  else if (decision === 'existing') message = `"${requested}" is already listed as "${category.name}". It has been added to your profile.`;
  else message = `Your requested service "${requested}" was not added: ${note} You can choose a listed service or send a new request from My profile.`;
  if (approved && !canAdd && !alreadyHas) message += ' You already offer 5 services, so remove one to add it.';

  await notify([profile.userId], {
    type: NOTIFICATION_TYPE.SERVICE_REQUEST_RESULT,
    title: approved ? 'Your service was added' : 'Service request not accepted',
    message,
    link: '/provider/profile',
    email: true,
  });
  await recordAdminAction({
    adminId,
    action: `service_request.${decision}`,
    targetType: 'profile',
    targetId: profile._id,
    reason: `"${requested}"${category ? ` -> ${category.name}` : ''}${note ? `. ${note}` : ''}`.slice(0, 500),
  });
  return {
    profileId: String(updated._id),
    status: updated.serviceRequest.status,
    category: category ? { id: String(category._id), name: category.name } : null,
  };
}
