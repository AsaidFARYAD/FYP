// Client-side checks that mirror the server rules in server/src/validators (FR-1.2), so
// people see mistakes beside the field before sending (UI-4). The server still checks
// everything. Each function returns { field: translationKey } for the fields with errors.

export const PHONE_REGEX = /^03\d{9}$/; // 03XXXXXXXXX, same as server constants/enums.js
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/; // >= 8 chars, letters and digits
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const REGISTERABLE_ROLES = Object.freeze(['user', 'provider', 'shop_owner']); // never admin (SEC-8)

const blank = (v) => !v || !String(v).trim();

export function emailError(email) {
  if (blank(email)) return 'auth.errors.emailRequired';
  return EMAIL_REGEX.test(String(email).trim()) ? null : 'auth.errors.emailInvalid';
}

export function passwordError(password) {
  if (!password) return 'auth.errors.passwordRequired';
  if (!PASSWORD_REGEX.test(password)) return 'auth.errors.passwordWeak';
  if (password.length > 72) return 'auth.errors.passwordLong';
  return null;
}

function collect(entries) {
  return Object.fromEntries(entries.filter(([, v]) => v));
}

export function validateRegister({ name, email, phone, password, area, role }) {
  const n = String(name ?? '').trim();
  return collect([
    ['role', REGISTERABLE_ROLES.includes(role) ? null : 'auth.errors.roleRequired'],
    ['name', blank(n) ? 'auth.errors.nameRequired' : n.length < 3 || n.length > 60 ? 'auth.errors.nameLength' : null],
    ['email', emailError(email)],
    ['phone', blank(phone) ? 'auth.errors.phoneRequired' : PHONE_REGEX.test(String(phone).trim()) ? null : 'auth.errors.phoneInvalid'],
    ['password', passwordError(password)],
    ['area', blank(area) ? 'auth.errors.areaRequired' : String(area).trim().length > 60 ? 'auth.errors.areaLength' : null],
  ]);
}

export function validateLogin({ identifier, password }) {
  return collect([
    ['identifier', blank(identifier) ? 'auth.errors.identifierRequired' : null],
    ['password', password ? null : 'auth.errors.passwordRequired'],
  ]);
}

export function validateReset({ password, confirm }) {
  return collect([
    ['password', passwordError(password)],
    ['confirm', password && confirm !== password ? 'auth.errors.passwordMismatch' : null],
  ]);
}

// Where each role lands after login (FR-1.4 "opens the role dashboard").
export function homeForRole(role) {
  return { provider: '/provider', shop_owner: '/shop', admin: '/admin/verifications' }[role] ?? '/';
}
