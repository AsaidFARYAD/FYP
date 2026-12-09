// Statistics for the administrator (FR-9.5, UC-18, D-74). Read only, computed on request.
import {
  User, JobRequest, ProviderProfile, Shop, Report,
} from '../../models/index.js';
import { COLLECTIONS } from '../../constants/collections.js';
import {
  ACCOUNT_STATUS, SHOP_STATUS, REPORT_STATUS, VERIFICATION_STATUS,
} from '../../constants/enums.js';
import { publicUrl } from '../../utils/fileStorage.js';

const TOP = 10;

export async function getStats() {
  const [membersByRole, jobsByStatus, jobsByCategory, jobsByArea, topProviders, activeShops, queues] = await Promise.all([
    // Members by role and account status
    User.aggregate([
      { $group: { _id: { role: '$role', status: '$status' }, count: { $sum: 1 } } },
    ]),
    JobRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    // Jobs by category
    JobRequest.aggregate([
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $lookup: { from: COLLECTIONS.CATEGORIES, localField: '_id', foreignField: '_id', as: 'category' } },
      { $project: { count: 1, name: { $ifNull: [{ $first: '$category.name' }, '?'] } } },
    ]),
    // Jobs by area: the customer's area from registration (jobs have only a map point)
    JobRequest.aggregate([
      { $lookup: { from: COLLECTIONS.USERS, localField: 'customerId', foreignField: '_id', as: 'customer' } },
      { $group: { _id: { $toLower: { $ifNull: [{ $first: '$customer.area' }, '?'] } }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 },
    ]),
    // Top-rated providers: verified, active, at least one review
    ProviderProfile.aggregate([
      { $match: { 'verification.status': VERIFICATION_STATUS.VERIFIED, ratingCount: { $gte: 1 } } },
      { $lookup: { from: COLLECTIONS.USERS, localField: 'userId', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $match: { 'user.status': ACCOUNT_STATUS.ACTIVE } },
      { $sort: { ratingAvg: -1, ratingCount: -1, completedJobs: -1 } },
      { $limit: TOP },
      { $project: { name: '$user.name', area: '$user.area', ratingAvg: 1, ratingCount: 1, completedJobs: 1, profilePhoto: 1 } },
    ]),
    // Active shops: approved, with an active owner
    Shop.aggregate([
      { $match: { status: SHOP_STATUS.APPROVED } },
      { $lookup: { from: COLLECTIONS.USERS, localField: 'ownerId', foreignField: '_id', as: 'owner' } },
      { $match: { 'owner.status': ACCOUNT_STATUS.ACTIVE } },
      { $count: 'count' },
    ]),
    Promise.all([
      ProviderProfile.countDocuments({ 'verification.status': VERIFICATION_STATUS.PENDING }),
      Shop.countDocuments({ status: SHOP_STATUS.PENDING }),
      Report.countDocuments({ status: REPORT_STATUS.OPEN }),
    ]),
  ]);

  const roles = {};
  for (const row of membersByRole) {
    const { role, status } = row._id;
    roles[role] ??= { total: 0, active: 0, suspended: 0, blocked: 0 };
    roles[role].total += row.count;
    roles[role][status] = (roles[role][status] ?? 0) + row.count;
  }

  return {
    members: roles,
    jobs: {
      total: jobsByStatus.reduce((n, r) => n + r.count, 0),
      byStatus: Object.fromEntries(jobsByStatus.map((r) => [r._id, r.count])),
      byCategory: jobsByCategory.map((r) => ({ categoryId: String(r._id), name: r.name, count: r.count })),
      byArea: jobsByArea.map((r) => ({ area: r._id, count: r.count })),
    },
    topProviders: topProviders.map((p) => ({
      profileId: String(p._id), name: p.name, area: p.area, ratingAvg: p.ratingAvg, ratingCount: p.ratingCount,
      completedJobs: p.completedJobs ?? 0, profilePhoto: publicUrl(p.profilePhoto),
    })),
    activeShops: activeShops[0]?.count ?? 0,
    queues: { verifications: queues[0], shops: queues[1], reports: queues[2] },
  };
}
