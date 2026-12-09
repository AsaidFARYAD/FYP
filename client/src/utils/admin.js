// Small rules for the admin pages, kept apart from React so they can be unit tested.
// They mirror the server rules (D-72, D-75, D-76); the server checks them again.

export const WEIGHT_KEYS = ['w1', 'w2', 'w3', 'w4', 'w5'];

// A reason or note is 3 to 500 characters (FR-9.6: every action is logged with it).
export function reasonError(text, { required = true } = {}) {
  const value = (text ?? '').trim();
  if (!value) return required ? 'admin.errors.reasonRequired' : null;
  if (value.length < 3 || value.length > 500) return 'admin.errors.reasonLength';
  return null;
}

// Which account actions are possible from each status (Figure 4.16).
export function accountActions(status, role) {
  if (role === 'admin') return [];
  return {
    active: ['warn', 'suspend', 'block'],
    suspended: ['reinstate', 'block'],
    blocked: [],
  }[status] ?? [];
}

// Report actions: a profile cannot be "hidden"; the admin suspends the account (D-70).
export function reportActions(targetType) {
  const all = ['dismiss', 'hide', 'warn', 'suspend', 'block'];
  return targetType === 'profile' ? all.filter((a) => a !== 'hide') : all;
}

// Shop actions for each status (Figure 4.17); the ones in NOTE_NEEDED need a note.
export function shopActions(status) {
  return { pending: ['approve', 'reject'], approved: ['suspend'], suspended: ['restore'], rejected: [] }[status] ?? [];
}
export const NOTE_NEEDED = ['reject', 'suspend'];

// The sum of the five weights, rounded to 3 places so 0.1 + 0.2 shows as 0.3.
export function weightsSum(weights) {
  return Math.round(WEIGHT_KEYS.reduce((sum, k) => sum + Number(weights?.[k] ?? 0), 0) * 1000) / 1000;
}

const WHOLE_LIMITS = {
  defaultRadiusKm: [1, 25], dMaxKm: [1, 50], jobExpiryDays: [1, 60], autoConfirmHours: [1, 240],
  reviewWindowDays: [1, 60], directTimeoutHours: [1, 48], reportThreshold: [1, 20], reportWindowDays: [1, 365],
};
export const SETTING_FIELDS = Object.keys(WHOLE_LIMITS);
export const settingLimits = (field) => WHOLE_LIMITS[field];

// Returns { field: translationKey } for the settings form (strings from inputs).
export function validateSettings(form) {
  const errors = {};
  for (const k of WEIGHT_KEYS) {
    const n = Number(form.weights?.[k]);
    if (form.weights?.[k] === '' || !Number.isFinite(n) || n < 0 || n > 1) errors[`weights.${k}`] = 'admin.errors.fraction';
  }
  if (!Object.keys(errors).length && Math.abs(weightsSum(form.weights) - 1) > 0.001) errors.weights = 'admin.errors.weightsSum';
  const threshold = Number(form.confidenceThreshold);
  if (form.confidenceThreshold === '' || !Number.isFinite(threshold) || threshold < 0 || threshold > 1) errors.confidenceThreshold = 'admin.errors.fraction';
  for (const [field, [min, max]] of Object.entries(WHOLE_LIMITS)) {
    const n = Number(form[field]);
    if (form[field] === '' || !Number.isInteger(n) || n < min || n > max) errors[field] = 'admin.errors.whole';
  }
  return errors;
}

// The form's strings back to numbers for the API.
export function settingsToApi(form, reason) {
  const out = {
    weights: Object.fromEntries(WEIGHT_KEYS.map((k) => [k, Number(form.weights[k])])),
    confidenceThreshold: Number(form.confidenceThreshold),
  };
  for (const field of SETTING_FIELDS) out[field] = Number(form[field]);
  if (reason?.trim()) out.reason = reason.trim();
  return out;
}

// A metric between 0 and 1 as a percentage, or a dash when missing.
export function percent(value) {
  return Number.isFinite(value) ? `${Math.round(value * 1000) / 10}%` : '–';
}
