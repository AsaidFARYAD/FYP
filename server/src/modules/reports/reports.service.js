// Reports (FR-7.6, UC-12, D-65). A member reports a review, a provider profile, a
// shop or a job with a reason. The report is saved as Open with the owner of the
// reported content (used later for BR-10). Moderation, the upheld/dismissed decision
// and the BR-10 suspension come with the admin screen in Increment 6.
import { Report, Review, ProviderProfile, Shop, JobRequest } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { REPORT_STATUS, REPORT_TARGET } from '../../constants/enums.js';

// Finds the owner of the reported content, or null when it does not exist.
async function contentOwner(targetType, targetId) {
  switch (targetType) {
    case REPORT_TARGET.REVIEW:
      return (await Review.findById(targetId).select('reviewerId').lean())?.reviewerId;
    case REPORT_TARGET.PROFILE: // a provider profile id, as opened from search
      return (await ProviderProfile.findById(targetId).select('userId').lean())?.userId;
    case REPORT_TARGET.SHOP:
      return (await Shop.findById(targetId).select('ownerId').lean())?.ownerId;
    default:
      return (await JobRequest.findById(targetId).select('customerId').lean())?.customerId;
  }
}

// POST /api/reports
export async function createReport(reporterId, { targetType, targetId, reason, details }) {
  const ownerId = await contentOwner(targetType, targetId);
  if (!ownerId) throw ApiError.notFound('The item you are reporting was not found.');
  if (String(ownerId) === String(reporterId)) throw ApiError.badRequest('You cannot report your own content.');
  // One open report per member and item, so a double click does not count twice.
  if (await Report.exists({ reporterId, targetType, targetId, status: REPORT_STATUS.OPEN })) {
    throw ApiError.conflict('You have already reported this. The administrator will review it.');
  }
  const report = await Report.create({ reporterId, targetType, targetId, ownerId, reason, details });
  return { id: String(report._id), status: report.status };
}
