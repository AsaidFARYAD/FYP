// Client checks mirror the server rules (FR-1.2) and never allow the admin role (SEC-8).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateRegister, validateLogin, validateReset, homeForRole, REGISTERABLE_ROLES } from '../../src/utils/validation.js';

const good = { role: 'user', name: 'Ali Raza', email: 'ali@example.com', phone: '03001234567', password: 'secret123', area: 'Block C' };

test('a correct registration has no errors', () => {
  assert.deepEqual(validateRegister(good), {});
});

test('admin cannot be chosen at registration', () => {
  assert.ok(!REGISTERABLE_ROLES.includes('admin'));
  assert.equal(validateRegister({ ...good, role: 'admin' }).role, 'auth.errors.roleRequired');
});

test('phone must be 03XXXXXXXXX and the password needs letters and digits', () => {
  assert.equal(validateRegister({ ...good, phone: '3001234567' }).phone, 'auth.errors.phoneInvalid');
  assert.equal(validateRegister({ ...good, password: 'abcdefgh' }).password, 'auth.errors.passwordWeak');
  assert.equal(validateRegister({ ...good, password: '1234567' }).password, 'auth.errors.passwordWeak');
});

test('empty fields are reported beside each field', () => {
  const e = validateRegister({ role: 'provider' });
  assert.deepEqual(Object.keys(e).sort(), ['area', 'email', 'name', 'password', 'phone']);
});

test('login needs both fields; reset needs matching passwords', () => {
  assert.deepEqual(Object.keys(validateLogin({})).sort(), ['identifier', 'password']);
  assert.equal(validateReset({ password: 'secret123', confirm: 'secret124' }).confirm, 'auth.errors.passwordMismatch');
  assert.deepEqual(validateReset({ password: 'secret123', confirm: 'secret123' }), {});
});

test('each role lands on its own page after login (FR-1.4)', () => {
  assert.equal(homeForRole('provider'), '/provider');
  assert.equal(homeForRole('shop_owner'), '/shop');
  assert.equal(homeForRole('admin'), '/admin/verifications');
  assert.equal(homeForRole('user'), '/');
});
