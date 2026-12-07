// Records every administrator action with time and reason (FR-9.6).
// Every admin service calls this after a successful change.
import { AdminLog } from '../../models/index.js';

export async function recordAdminAction({ adminId, action, targetType, targetId, reason }) {
  await AdminLog.create({ adminId, action, targetType, targetId, reason });
}
