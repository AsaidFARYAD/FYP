// Account control by the administrator (FR-9.3, BR-10, Table 3.6, D-71, D-72).
//   warn       notification + email with the reason; nothing else changes
//   suspend    status Suspended, sessions ended (tokenVersion + 1)
//   block      status Blocked, sessions ended
//   reinstate  a suspended account becomes Active again (Figure 4.16)
// Suspending or blocking tells the other party of every active job. Admin accounts are
// never changed here. Every action is logged with its reason (FR-9.6).
import { User, JobRequest, Report, Setting } from '../../models/index.js';
import {
  ROLES, ACCOUNT_STATUS, JOB_STATUS, REPORT_STATUS, NOTIFICATION_TYPE,
} from '../../constants/enums.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex } from '../../utils/geo.js';
import { notify } from '../notifications/notifications.service.js';
import { recordAdminAction } from '../audit/adminLog.service.js';

const PAGE_SIZE = 20;
const ACTIVE_JOB = [JOB_STATUS.ASSIGNED, JOB_STATUS.IN_PROGRESS];

// From which status each action may start (state diagram Figure 4.16).
const ALLOWED_FROM = {
  warn: [ACCOUNT_STATUS.ACTIVE],
  suspend: [ACCOUNT_STATUS.ACTIVE],
  block: [ACCOUNT_STATUS.ACTIVE, ACCOUNT_STATUS.SUSPENDED],
  reinstate: [ACCOUNT_STATUS.SUSPENDED],
};
const NEW_STATUS = { suspend: ACCOUNT_STATUS.SUSPENDED, block: ACCOUNT_STATUS.BLOCKED, reinstate: ACCOUNT_STATUS.ACTIVE };

export function userView(u) {
  return {
    id: String(u._id), name: u.name, email: u.email, phone: u.phone, role: u.role, area: u.area,
    status: u.status, emailVerified: Boolean(u.emailVerified), createdAt: u.createdAt,
  };
}

// GET /api/admin/users: newest first, by role, status or a name/email/phone search.
export async function listUsers({ role, status, q, page = 1 }) {
  const filter = {
    ...(role && { role }),
    ...(status && { status }),
    ...(q && { $or: ['name', 'email', 'phone'].map((f) => ({ [f]: new RegExp(escapeRegex(q), 'i') })) }),
  };
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    User.countDocuments(filter),
  ]);
  return { users: users.map(userView), total, page, pageSize: PAGE_SIZE };
}

// The other party of each active job of this account (customer or hired provider).
async function tellActiveJobParties(userId, newStatus) {
  const jobs = await JobRequest.find({
    status: { $in: ACTIVE_JOB },
    $or: [{ customerId: userId }, { assignedProviderId: userId }],
  }).select('customerId assignedProviderId').lean();
  for (const job of jobs) {
    const customerSide = String(job.customerId) === String(userId);
    const other = customerSide ? job.assignedProviderId : job.customerId;
    await notify([other], {
      type: NOTIFICATION_TYPE.PARTY_SUSPENDED,
      title: 'Account on your job is not active',
      message: `The ${customerSide ? 'customer' : 'provider'} of this job has been ${newStatus} by the administrator. You can cancel the job with a reason.`,
      link: customerSide ? `/provider/jobs/${job._id}` : `/jobs/${job._id}`,
    });
  }
}

// One action on one account. `logAction` lets BR-10 log it as user.auto_suspend.
export async function applyAccountAction(adminId, userId, { action, reason, logAction }) {
  const user = await User.findById(userId).select('role status').lean();
  if (!user) throw ApiError.notFound('Account not found.');
  if (user.role === ROLES.ADMIN) throw ApiError.forbidden('Administrator accounts cannot be changed here.');
  if (!ALLOWED_FROM[action].includes(user.status)) {
    throw ApiError.conflict(`This account is ${user.status}; it cannot be given the action "${action}".`);
  }

  if (action === 'warn') {
    await notify([userId], {
      type: NOTIFICATION_TYPE.ACCOUNT_WARNING,
      title: 'Warning from the administrator',
      message: `${reason} Please follow the community rules; repeated problems can suspend your account.`,
      link: '/notifications',
      email: true,
    });
  } else {
    const status = NEW_STATUS[action];
    // Conditional update: two admins acting at once cannot both change it.
    const update = { $set: { status } };
    if (action !== 'reinstate') update.$inc = { tokenVersion: 1 }; // ends every session (SEC-2)
    const changed = await User.updateOne({ _id: userId, status: user.status }, update);
    if (changed.modifiedCount === 0) throw ApiError.conflict('The account was changed by someone else. Reload and try again.');
    if (action !== 'reinstate') await tellActiveJobParties(userId, status);
  }

  await recordAdminAction({ adminId, action: logAction ?? `user.${action}`, targetType: 'user', targetId: userId, reason });
  return userView(await User.findById(userId).lean());
}

// BR-10: after a report is upheld, three upheld reports in 30 days (settings) suspend
// an active account for review. Returns true when the account was suspended now.
export async function checkReportThreshold(adminId, ownerId) {
  if (!ownerId) return false;
  const owner = await User.findById(ownerId).select('role status').lean();
  if (!owner || owner.role === ROLES.ADMIN || owner.status !== ACCOUNT_STATUS.ACTIVE) return false;

  const s = await Setting.findOne().select('reportThreshold reportWindowDays').lean();
  const threshold = s?.reportThreshold ?? 3;
  const days = s?.reportWindowDays ?? 30;
  const upheld = await Report.countDocuments({
    ownerId, status: REPORT_STATUS.UPHELD, handledAt: { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) },
  });
  if (upheld < threshold) return false;

  await applyAccountAction(adminId, ownerId, {
    action: 'suspend',
    reason: `${upheld} upheld reports in ${days} days (BR-10). Suspended for review.`,
    logAction: 'user.auto_suspend',
  });
  return true;
}
