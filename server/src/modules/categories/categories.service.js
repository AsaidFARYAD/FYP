// Category rules (FR-9.4, USE-4). Categories are never deleted, only deactivated,
// because jobs, profiles and training samples refer to them.
// Merging moves everything to the target category (D-68).
import {
  Category, JobRequest, ProviderProfile, Shop, TrainingSample,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { recordAdminAction } from '../audit/adminLog.service.js';

const PUBLIC_FIELDS = 'name nameUrdu type relatedIds';

// Public list: active categories only (GET /api/categories).
export async function listActive({ type } = {}) {
  const filter = { isActive: true, ...(type && { type }) };
  return Category.find(filter).select(PUBLIC_FIELDS).sort({ name: 1 }).lean();
}

// Admin list: including inactive ones.
export async function listAll({ type } = {}) {
  return Category.find(type ? { type } : {}).sort({ type: 1, name: 1 }).lean();
}

async function assertRelatedExist(relatedIds, selfId) {
  if (!relatedIds?.length) return;
  if (selfId && relatedIds.some((id) => String(id) === String(selfId))) {
    throw ApiError.badRequest('A category cannot be related to itself.', { relatedIds: 'Remove this category.' });
  }
  const count = await Category.countDocuments({ _id: { $in: relatedIds } });
  if (count !== new Set(relatedIds.map(String)).size) {
    throw ApiError.badRequest('A related category does not exist.', { relatedIds: 'Unknown category.' });
  }
}

export async function create(adminId, data) {
  await assertRelatedExist(data.relatedIds);
  if (await Category.exists({ name: data.name })) {
    throw ApiError.conflict('Category already exists.', { name: 'This name is already used.' });
  }
  const category = await Category.create(data);
  await recordAdminAction({
    adminId, action: 'category.create', targetType: 'category', targetId: category._id,
  });
  return category.toObject();
}

export async function update(adminId, id, { reason, ...changes }) {
  await assertRelatedExist(changes.relatedIds, id);
  if (changes.name && (await Category.exists({ name: changes.name, _id: { $ne: id } }))) {
    throw ApiError.conflict('Category already exists.', { name: 'This name is already used.' });
  }
  const category = await Category.findByIdAndUpdate(id, { $set: changes }, { new: true, runValidators: true });
  if (!category) throw ApiError.notFound('Category not found.');

  const action =
    changes.isActive === false ? 'category.deactivate'
      : changes.isActive === true ? 'category.activate'
        : 'category.update';
  await recordAdminAction({ adminId, action, targetType: 'category', targetId: category._id, reason });
  return category.toObject();
}

// POST /api/admin/categories/:id/merge (FR-9.4, D-68): every record that points to the
// merged category A now points to B; A is deactivated, not deleted, and remembers B.
export async function merge(adminId, id, { targetId, reason }) {
  if (String(id) === String(targetId)) {
    throw ApiError.badRequest('Choose a different category to merge into.', { targetId: 'Choose another category.' });
  }
  const [from, into] = await Promise.all([Category.findById(id).lean(), Category.findById(targetId).lean()]);
  if (!from || !into) throw ApiError.notFound('Category not found.');
  if (from.type !== into.type) {
    throw ApiError.badRequest('Only categories of the same type can be merged.', { targetId: 'Choose a category of the same type.' });
  }
  if (!from.isActive) throw ApiError.conflict('This category is already inactive.');
  if (!into.isActive) throw ApiError.badRequest('The target category is inactive.', { targetId: 'Choose an active category.' });

  const moved = {};
  moved.jobs = (await JobRequest.updateMany({ categoryId: from._id }, { $set: { categoryId: into._id } })).modifiedCount;
  moved.shops = (await Shop.updateMany({ categoryId: from._id }, { $set: { categoryId: into._id } })).modifiedCount;
  moved.trainingSamples = (await TrainingSample.updateMany({ categoryId: from._id }, { $set: { categoryId: into._id } })).modifiedCount;
  // Providers: add B where A is listed (no duplicates), then remove A.
  await ProviderProfile.updateMany({ categoryIds: from._id }, { $addToSet: { categoryIds: into._id } });
  moved.providers = (await ProviderProfile.updateMany({ categoryIds: from._id }, { $pull: { categoryIds: from._id } })).modifiedCount;
  // Related-category links: the same, but B is never related to itself.
  await Category.updateMany({ relatedIds: from._id, _id: { $ne: into._id } }, { $addToSet: { relatedIds: into._id } });
  await Category.updateMany({ relatedIds: from._id }, { $pull: { relatedIds: from._id } });

  await Category.updateOne({ _id: from._id }, { $set: { isActive: false, mergedInto: into._id, relatedIds: [] } });
  await recordAdminAction({
    adminId, action: 'category.merge', targetType: 'category', targetId: from._id,
    reason: `Into ${into.name} (${moved.jobs} jobs, ${moved.providers} providers, ${moved.shops} shops, ${moved.trainingSamples} samples). ${reason}`.slice(0, 500),
  });
  return { from: String(from._id), into: String(into._id), moved };
}
