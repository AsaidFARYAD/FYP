// Rule settings (AI-3, D-75) and the administrator log (FR-9.6).
import { Setting, AdminLog, User } from '../../models/index.js';
import { recordAdminAction } from '../audit/adminLog.service.js';

const FIELDS = [
  'weights', 'confidenceThreshold', 'defaultRadiusKm', 'dMaxKm', 'jobExpiryDays', 'autoConfirmHours',
  'reviewWindowDays', 'directTimeoutHours', 'reportThreshold', 'reportWindowDays',
];
const PAGE_SIZE = 30;

function settingsView(doc) {
  const s = doc.toObject ? doc.toObject() : doc;
  const view = Object.fromEntries(FIELDS.map((f) => [f, s[f]]));
  view.weights = { w1: s.weights.w1, w2: s.weights.w2, w3: s.weights.w3, w4: s.weights.w4, w5: s.weights.w5 };
  view.updatedAt = s.updatedAt ?? null;
  return view;
}

// The single settings document; created with the SDD defaults if the seed was not run.
async function currentSettings() {
  return (await Setting.findOne()) ?? Setting.create({});
}

// GET /api/admin/settings
export async function getSettings() {
  return settingsView(await currentSettings());
}

// POST /api/admin/settings: saves only the values sent. The weights come as a set of
// five that add up to 1 (checked by the validator).
export async function saveSettings(adminId, { reason, ...changes }) {
  const doc = await currentSettings();
  const changed = [];
  for (const field of FIELDS) {
    if (changes[field] === undefined) continue;
    doc.set(field, changes[field]);
    changed.push(field);
  }
  doc.updatedBy = adminId;
  await doc.save();
  if (changed.length) {
    await recordAdminAction({
      adminId, action: 'settings.update', targetType: 'settings', targetId: doc._id,
      reason: `${changed.join(', ')}${reason ? ` — ${reason}` : ''}`.slice(0, 500),
    });
  }
  return settingsView(doc);
}

// GET /api/admin/logs: newest first, with the administrator's name.
export async function listLogs({ page = 1 }) {
  const [logs, total] = await Promise.all([
    AdminLog.find().sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    AdminLog.countDocuments(),
  ]);
  const admins = await User.find({ _id: { $in: logs.map((l) => l.adminId) } }).select('name').lean();
  const nameOf = new Map(admins.map((a) => [String(a._id), a.name]));
  return {
    total, page, pageSize: PAGE_SIZE,
    logs: logs.map((l) => ({
      id: String(l._id), admin: nameOf.get(String(l.adminId)) ?? '', action: l.action,
      targetType: l.targetType ?? null, targetId: l.targetId ? String(l.targetId) : null,
      reason: l.reason ?? '', at: l.createdAt,
    })),
  };
}
