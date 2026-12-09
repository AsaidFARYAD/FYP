// Report moderation (FR-9.3, Figure 4.7, UC-14, D-70 to D-72).
// The administrator dismisses a report or upholds it with one action:
//   hide     the reported review or job is hidden, a shop is suspended (D-70)
//   warn / suspend / block   act on the account of the content's owner (D-71, D-72)
// After an upheld report, BR-10 is checked. Everything is logged with the reason.
import {
  Report, Review, ProviderProfile, Shop, JobRequest, User, Setting,
} from '../../models/index.js';
import { REPORT_STATUS, REPORT_TARGET, REVIEW_STATUS } from '../../constants/enums.js';
import { ApiError } from '../../utils/ApiError.js';
import { refreshRating } from '../reviews/reviews.service.js';
import { recordAdminAction } from '../audit/adminLog.service.js';
import { applyAccountAction, checkReportThreshold } from './accounts.service.js';
import { decideShop } from './approvals.service.js';

const PAGE_SIZE = 20;
const DAY = 24 * 60 * 60 * 1000;

// A short description of the reported content, so the admin can judge it in the list.
async function contentSummary(report) {
  const id = report.targetId;
  switch (report.targetType) {
    case REPORT_TARGET.REVIEW: {
      const r = await Review.findById(id).select('rating comment status targetType').lean();
      return r && { text: r.comment ?? '', rating: r.rating, hidden: r.status === REVIEW_STATUS.HIDDEN, link: null };
    }
    case REPORT_TARGET.PROFILE: {
      const p = await ProviderProfile.findById(id).select('userId bio').lean();
      const u = p && await User.findById(p.userId).select('name').lean();
      return p && { text: u?.name ?? '', detail: p.bio ?? '', hidden: false, link: `/providers/${id}` };
    }
    case REPORT_TARGET.SHOP: {
      const s = await Shop.findById(id).select('name description status').lean();
      return s && { text: s.name, detail: s.description ?? '', hidden: s.status === 'suspended', status: s.status, link: `/shops/${id}` };
    }
    default: {
      const j = await JobRequest.findById(id).select('description status isHidden').lean();
      return j && { text: j.description, hidden: Boolean(j.isHidden), status: j.status, link: null };
    }
  }
}

// GET /api/admin/reports?status=open (default): oldest first, with the owner's upheld
// reports in the BR-10 window so the admin sees how close the account is to suspension.
export async function listReports({ status = REPORT_STATUS.OPEN, page = 1 }) {
  const filter = { status };
  const [reports, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: status === REPORT_STATUS.OPEN ? 1 : -1 })
      .skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    Report.countDocuments(filter),
  ]);
  const s = await Setting.findOne().select('reportWindowDays reportThreshold').lean();
  const since = new Date(Date.now() - (s?.reportWindowDays ?? 30) * DAY);
  const people = await User.find({ _id: { $in: reports.flatMap((r) => [r.reporterId, r.ownerId]) } })
    .select('name role status').lean();
  const byId = new Map(people.map((p) => [String(p._id), p]));

  const items = [];
  for (const r of reports) {
    const owner = byId.get(String(r.ownerId));
    items.push({
      id: String(r._id),
      targetType: r.targetType, targetId: String(r.targetId),
      reason: r.reason, details: r.details ?? '',
      status: r.status, action: r.action ?? null, createdAt: r.createdAt, handledAt: r.handledAt ?? null,
      reporter: { name: byId.get(String(r.reporterId))?.name ?? '' },
      owner: owner ? {
        id: String(owner._id), name: owner.name, role: owner.role, status: owner.status,
        upheldReports: await Report.countDocuments({ ownerId: owner._id, status: REPORT_STATUS.UPHELD, handledAt: { $gte: since } }),
      } : null,
      content: await contentSummary(r),
    });
  }
  return { reports: items, total, page, pageSize: PAGE_SIZE, reportThreshold: s?.reportThreshold ?? 3 };
}

// Hides or restores a review, a job or a shop (D-70). Logged unless the caller logs it.
export async function setContentHidden(adminId, type, id, { hidden, reason, log = true }) {
  if (type === 'shop') {
    return decideShop(adminId, id, { action: hidden ? 'suspend' : 'restore', note: reason });
  }
  if (type === 'review') {
    const review = await Review.findOneAndUpdate(
      { _id: id, status: hidden ? REVIEW_STATUS.VISIBLE : REVIEW_STATUS.HIDDEN },
      { $set: { status: hidden ? REVIEW_STATUS.HIDDEN : REVIEW_STATUS.VISIBLE } },
      { new: true }
    ).lean();
    if (!review) {
      if (!(await Review.exists({ _id: id }))) throw ApiError.notFound('Review not found.');
      throw ApiError.conflict(hidden ? 'This review is already hidden.' : 'This review is not hidden.');
    }
    await refreshRating(review); // a hidden review does not count in the rating
  } else {
    const job = await JobRequest.findOneAndUpdate(
      { _id: id, isHidden: hidden ? { $ne: true } : true },
      { $set: { isHidden: hidden } },
      { new: true }
    ).lean();
    if (!job) {
      if (!(await JobRequest.exists({ _id: id }))) throw ApiError.notFound('Job not found.');
      throw ApiError.conflict(hidden ? 'This job is already hidden.' : 'This job is not hidden.');
    }
  }
  if (log) await recordAdminAction({ adminId, action: `${type}.${hidden ? 'hide' : 'restore'}`, targetType: type, targetId: id, reason });
  return { type, id: String(id), hidden };
}

// PATCH /api/admin/reports/:id
export async function decideReport(adminId, reportId, { action, reason }) {
  const report = await Report.findById(reportId).lean();
  if (!report) throw ApiError.notFound('Report not found.');
  if (report.status !== REPORT_STATUS.OPEN) throw ApiError.conflict('This report has already been handled.');
  if (action === 'hide' && report.targetType === REPORT_TARGET.PROFILE) {
    throw ApiError.badRequest('A profile is hidden by suspending the account. Choose Suspend.');
  }

  // Claim the report first, so two admins cannot handle it at the same time.
  const status = action === 'dismiss' ? REPORT_STATUS.DISMISSED : REPORT_STATUS.UPHELD;
  const claimed = await Report.updateOne(
    { _id: reportId, status: REPORT_STATUS.OPEN },
    { $set: { status, action, handledBy: adminId, handledAt: new Date() } }
  );
  if (claimed.modifiedCount === 0) throw ApiError.conflict('This report has already been handled.');

  try {
    if (action === 'hide') {
      await setContentHidden(adminId, report.targetType, report.targetId, { hidden: true, reason });
    } else if (action !== 'dismiss') {
      await applyAccountAction(adminId, report.ownerId, { action, reason });
    }
  } catch (err) {
    // The action could not be done (for example the account is already blocked):
    // the report goes back to Open so the admin can choose again.
    await Report.updateOne({ _id: reportId }, { $set: { status: REPORT_STATUS.OPEN }, $unset: { action: 1, handledBy: 1, handledAt: 1 } });
    throw err;
  }

  await recordAdminAction({ adminId, action: `report.${action === 'dismiss' ? 'dismiss' : 'uphold'}`, targetType: 'report', targetId: report._id, reason });
  const autoSuspended = status === REPORT_STATUS.UPHELD && action !== 'suspend' && action !== 'block'
    ? await checkReportThreshold(adminId, report.ownerId)
    : false;
  return { id: String(report._id), status, action, autoSuspended };
}
