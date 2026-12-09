// FR-4.5, D-64: the provider's summary for the current month, on the dashboard.
//   completedJobs  jobs confirmed this month (confirmation is when BR-4 counts a job)
//   rating         average stars and number of reviews received this month
//   reliability    completed / accepted jobs since joining (BR-4)
// "This month" is the calendar month in Pakistan time (UTC+5), like the shop hours.
import mongoose from 'mongoose';
import { JobRequest, Review, ProviderProfile } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { JOB_STATUS, REVIEW_STATUS } from '../../constants/enums.js';

const PAKISTAN_OFFSET_MS = 5 * 60 * 60 * 1000;

// The start and end of the Pakistan calendar month that contains `now`, as UTC dates.
export function monthRange(now = new Date()) {
  const local = new Date(now.getTime() + PAKISTAN_OFFSET_MS);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  return {
    month: `${y}-${String(m + 1).padStart(2, '0')}`,
    from: new Date(Date.UTC(y, m, 1) - PAKISTAN_OFFSET_MS),
    to: new Date(Date.UTC(y, m + 1, 1) - PAKISTAN_OFFSET_MS),
  };
}

export async function monthlySummary(userId, now = new Date()) {
  const profile = await ProviderProfile.findOne({ userId }).select('acceptedJobs completedJobs').lean();
  if (!profile) throw ApiError.conflict('Save your profile first.', { profile: 'Save your profile first.' });
  const { month, from, to } = monthRange(now);
  const providerId = new mongoose.Types.ObjectId(String(userId));

  const [completedJobs, [ratingRow]] = await Promise.all([
    JobRequest.countDocuments({ assignedProviderId: providerId, status: JOB_STATUS.COMPLETED, confirmedAt: { $gte: from, $lt: to } }),
    Review.aggregate([
      { $match: { providerId, status: REVIEW_STATUS.VISIBLE, createdAt: { $gte: from, $lt: to } } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
  ]);

  return {
    month,
    completedJobs,
    ratingAvg: ratingRow ? Math.round(ratingRow.avg * 10) / 10 : null,
    ratingCount: ratingRow?.count ?? 0,
    reliability: profile.acceptedJobs > 0 ? Math.round((profile.completedJobs / profile.acceptedJobs) * 100) / 100 : null,
    acceptedJobsTotal: profile.acceptedJobs,
    completedJobsTotal: profile.completedJobs,
  };
}
