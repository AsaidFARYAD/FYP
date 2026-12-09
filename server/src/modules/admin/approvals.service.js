// Approval queues (FR-9.1, FR-9.2, Figure 4.14, Figure 4.17, UC-13).
// The provider or shop owner is told the result in the app and by email.
import path from 'node:path';
import fs from 'node:fs/promises';
import { ProviderProfile, Shop, User, Category } from '../../models/index.js';
import { VERIFICATION_STATUS, SHOP_STATUS, NOTIFICATION_TYPE } from '../../constants/enums.js';
import { ApiError } from '../../utils/ApiError.js';
import { env } from '../../config/env.js';
import { publicUrl } from '../../utils/fileStorage.js';
import { fromGeoPoint } from '../../utils/geo.js';
import { notify } from '../notifications/notifications.service.js';
import { recordAdminAction } from '../audit/adminLog.service.js';

const PAGE_SIZE = 20;

async function namesById(model, ids, fields) {
  const docs = await model.find({ _id: { $in: ids } }).select(fields).lean();
  return new Map(docs.map((d) => [String(d._id), d]));
}

// ---- Provider verification (FR-9.1) ----

// GET /api/admin/verifications: providers waiting, oldest first (first come, first served).
export async function listVerifications({ page = 1 }) {
  const filter = { 'verification.status': VERIFICATION_STATUS.PENDING };
  const [profiles, total] = await Promise.all([
    ProviderProfile.find(filter).sort({ updatedAt: 1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    ProviderProfile.countDocuments(filter),
  ]);
  const users = await namesById(User, profiles.map((p) => p.userId), 'name email phone area status emailVerified createdAt');
  const categories = await namesById(Category, profiles.flatMap((p) => p.categoryIds ?? []), 'name');
  return {
    total, page, pageSize: PAGE_SIZE,
    providers: profiles.map((p) => {
      const u = users.get(String(p.userId)) ?? {};
      return {
        profileId: String(p._id),
        name: u.name, email: u.email, phone: u.phone, area: u.area, accountStatus: u.status,
        emailVerified: Boolean(u.emailVerified), memberSince: u.createdAt,
        services: (p.categoryIds ?? []).map((id) => categories.get(String(id))?.name).filter(Boolean),
        skills: p.skills ?? [], experienceYears: p.experienceYears ?? null,
        profilePhoto: publicUrl(p.profilePhoto),
        submittedAt: p.updatedAt,
      };
    }),
  };
}

const CONTENT_TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

// GET /api/admin/verifications/:id/cnic/:side: the image file, for administrators only
// (SEC-5, D-75). Returns { absolute, contentType } for the controller to send.
export async function cnicFile(profileId, side) {
  const field = side === 'front' ? 'cnicFront' : 'cnicBack';
  const profile = await ProviderProfile.findById(profileId).select(`+verification.${field}`).lean();
  const relative = profile?.verification?.[field];
  if (!relative) throw ApiError.notFound('No CNIC image.');
  // The stored path is our own "cnic/<random>.<ext>", but check it never leaves the folder.
  const root = path.resolve(env.uploadPrivateDir);
  const absolute = path.resolve(root, relative);
  if (!absolute.startsWith(root + path.sep)) throw ApiError.notFound('No CNIC image.');
  try {
    await fs.access(absolute);
  } catch {
    throw ApiError.notFound('No CNIC image.');
  }
  const ext = path.extname(absolute).slice(1).toLowerCase();
  return { absolute, contentType: CONTENT_TYPES[ext] ?? 'application/octet-stream' };
}

// PATCH /api/admin/verifications/:id: Verified or Rejected with a note (Figure 4.14).
export async function decideVerification(adminId, profileId, { decision, note = '' }) {
  const status = decision === 'approve' ? VERIFICATION_STATUS.VERIFIED : VERIFICATION_STATUS.REJECTED;
  // Only a Pending profile can be decided; two admins cannot decide it twice.
  const profile = await ProviderProfile.findOneAndUpdate(
    { _id: profileId, 'verification.status': VERIFICATION_STATUS.PENDING },
    { $set: { 'verification.status': status, 'verification.note': note, 'verification.reviewedBy': adminId, 'verification.reviewedAt': new Date() } },
    { new: true }
  ).lean();
  if (!profile) {
    if (!(await ProviderProfile.exists({ _id: profileId }))) throw ApiError.notFound('Provider not found.');
    throw ApiError.conflict('This provider is not waiting for verification.');
  }

  await notify([profile.userId], {
    type: NOTIFICATION_TYPE.VERIFICATION_RESULT,
    title: decision === 'approve' ? 'You are verified' : 'Verification not accepted',
    message: decision === 'approve'
      ? 'Your CNIC was checked. Your profile now shows the Verified badge and you can send offers.'
      : `Your CNIC could not be accepted: ${note} You can upload clearer pictures from My profile.`,
    link: '/provider/profile',
    email: true,
  });
  await recordAdminAction({
    adminId, action: decision === 'approve' ? 'provider.verify' : 'provider.reject', targetType: 'profile', targetId: profile._id, reason: note || undefined,
  });
  return { profileId: String(profile._id), status };
}

// ---- Shop approval (FR-9.2, Figure 4.17) ----

export function adminShopView(shop, owner, category) {
  return {
    id: String(shop._id),
    name: shop.name, description: shop.description ?? '', address: shop.address ?? '',
    phone: shop.phone ?? '', whatsapp: shop.whatsapp ?? '',
    category: category ? { id: String(category._id), name: category.name } : null,
    location: fromGeoPoint(shop.location),
    timings: shop.timings ?? [],
    logo: publicUrl(shop.logo),
    photos: (shop.photos ?? []).map(publicUrl),
    status: shop.status, reviewNote: shop.reviewNote ?? '',
    ratingAvg: shop.ratingAvg ?? 0, ratingCount: shop.ratingCount ?? 0,
    owner: owner ? { id: String(owner._id), name: owner.name, email: owner.email, phone: owner.phone, status: owner.status } : null,
    createdAt: shop.createdAt, updatedAt: shop.updatedAt,
  };
}

// GET /api/admin/shops?status=pending (default): the queue, oldest change first.
export async function listShops({ status = SHOP_STATUS.PENDING, page = 1 }) {
  const filter = { status };
  const [shops, total] = await Promise.all([
    Shop.find(filter).sort({ updatedAt: 1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    Shop.countDocuments(filter),
  ]);
  const owners = await namesById(User, shops.map((s) => s.ownerId), 'name email phone status');
  const categories = await namesById(Category, shops.map((s) => s.categoryId), 'name');
  return {
    total, page, pageSize: PAGE_SIZE,
    shops: shops.map((s) => adminShopView(s, owners.get(String(s.ownerId)), categories.get(String(s.categoryId)))),
  };
}

// Which status each action moves from and to.
const SHOP_MOVES = {
  approve: { from: [SHOP_STATUS.PENDING], to: SHOP_STATUS.APPROVED },
  reject: { from: [SHOP_STATUS.PENDING], to: SHOP_STATUS.REJECTED },
  suspend: { from: [SHOP_STATUS.APPROVED], to: SHOP_STATUS.SUSPENDED }, // also "hide" a shop (D-70)
  restore: { from: [SHOP_STATUS.SUSPENDED], to: SHOP_STATUS.APPROVED },
};
const SHOP_MESSAGES = {
  approve: ['Your shop is approved', () => 'Your shop page is now public in Local shops.'],
  reject: ['Shop not approved', (note) => `Your shop was not approved: ${note} Edit it from My shop to send it again.`],
  suspend: ['Your shop is suspended', (note) => `Your shop is hidden from the public: ${note}`],
  restore: ['Your shop is restored', () => 'Your shop page is public again.'],
};

// PATCH /api/admin/shops/:id (also used by moderation to hide or restore a shop).
export async function decideShop(adminId, shopId, { action, note = '' }) {
  const move = SHOP_MOVES[action];
  const set = { status: move.to };
  const update = action === 'approve' || action === 'restore'
    ? { $set: set, $unset: { reviewNote: 1 } }
    : { $set: { ...set, reviewNote: note } };
  const shop = await Shop.findOneAndUpdate({ _id: shopId, status: { $in: move.from } }, update, { new: true }).lean();
  if (!shop) {
    const current = await Shop.findById(shopId).select('status').lean();
    if (!current) throw ApiError.notFound('Shop not found.');
    throw ApiError.conflict(`This shop is ${current.status}; it cannot be given the action "${action}".`);
  }

  const [title, message] = SHOP_MESSAGES[action];
  await notify([shop.ownerId], {
    type: NOTIFICATION_TYPE.SHOP_RESULT, title, message: message(note), link: '/shop', email: true,
  });
  await recordAdminAction({ adminId, action: `shop.${action}`, targetType: 'shop', targetId: shop._id, reason: note || undefined });
  return { id: String(shop._id), status: shop.status };
}
