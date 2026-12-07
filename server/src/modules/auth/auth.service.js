// Business rules for registration, email verification, login and password reset
// (SDD Figure 4.3, Figure 4.11, UC-01, UC-02, FR-1.1 to FR-1.6, SEC-1, SEC-2, SEC-8).
import bcrypt from 'bcrypt';
import { User } from '../../models/index.js';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { createOneTimeToken, hashToken } from '../../utils/tokens.js';
import { signAccessToken } from '../../utils/jwt.js';
import { toPublicUser } from '../../utils/publicUser.js';
import { sendEmail } from '../notifications/email.service.js';
import { verifyEmailTemplate, resetPasswordTemplate } from '../../emails/templates.js';
import { ACCOUNT_STATUS, REGISTERABLE_ROLES } from '../../constants/enums.js';
import {
  MAX_FAILED_LOGINS, LOCK_MINUTES, EMAIL_TOKEN_HOURS, RESET_TOKEN_MINUTES,
} from '../../constants/security.js';

const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;

// Compared against when no account matches, so a wrong email takes as long as a
// wrong password (an attacker cannot tell which accounts exist from timing).
// Created on first use with the same cost as real hashes.
let dummyHash;
const getDummyHash = async () =>
  (dummyHash ??= await bcrypt.hash('timing-equaliser-not-a-real-password', env.bcryptSaltRounds));

async function sendVerificationEmail(user) {
  const { token, stored } = createOneTimeToken(EMAIL_TOKEN_HOURS * HOUR);
  await User.updateOne({ _id: user._id }, { $set: { emailToken: stored } });
  await sendEmail({ to: user.email, ...verifyEmailTemplate(user.name, token) });
}

// UC-01 / FR-1.1: create an account (email not yet verified) and send the link.
export async function register({ name, email, phone, password, area, role }) {
  // Second line of defence for SEC-8 (the validator already rejects this).
  if (!REGISTERABLE_ROLES.includes(role)) throw ApiError.badRequest('Invalid role.');

  const existing = await User.findOne({ $or: [{ email }, { phone }] }).select('email phone').lean();
  if (existing) {
    const errors = {};
    if (existing.email === email) errors.email = 'This email is already registered.';
    if (existing.phone === phone) errors.phone = 'This phone number is already registered.';
    throw ApiError.conflict('Account already exists.', errors);
  }

  // A unique-index error (two sign-ups at the same moment) becomes 409 in errorHandler.
  const user = await User.create({
    name, email, phone, area, role,
    passwordHash: await bcrypt.hash(password, env.bcryptSaltRounds),
  });
  await sendVerificationEmail(user);
  return toPublicUser(user);
}

// FR-1.3: open the emailed link. Expired or used links are rejected.
export async function verifyEmail(token) {
  const user = await User.findOneAndUpdate(
    { 'emailToken.hash': hashToken(token), 'emailToken.expiresAt': { $gt: new Date() } },
    { $set: { emailVerified: true }, $unset: { emailToken: 1 } },
    { new: true }
  );
  if (!user) throw ApiError.badRequest('This verification link is invalid or has expired.');
  return toPublicUser(user);
}

// Figure 4.3 "[expired] resend link". Same reply whether or not the email exists.
export async function resendVerification(email) {
  const user = await User.findOne({ email, emailVerified: false, status: ACCOUNT_STATUS.ACTIVE });
  if (user) await sendVerificationEmail(user);
}

// UC-02 / Figure 4.11: log in with email or phone; lock for 15 minutes after 5 failures.
export async function login({ identifier, password }) {
  const lookup = identifier.includes('@')
    ? { email: identifier.toLowerCase() }
    : { phone: identifier };
  const user = await User.findOne(lookup).select('+passwordHash');

  if (!user) {
    await bcrypt.compare(password, await getDummyHash());
    throw ApiError.unauthorized('Invalid email/phone or password.');
  }

  if (user.lockUntil && user.lockUntil > new Date()) {
    const minutes = Math.ceil((user.lockUntil - Date.now()) / MINUTE);
    throw ApiError.locked(`Too many failed attempts. Try again in ${minutes} minute(s).`);
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    await recordFailedLogin(user._id);
    throw ApiError.unauthorized('Invalid email/phone or password.');
  }

  if (user.status !== ACCOUNT_STATUS.ACTIVE) {
    throw ApiError.forbidden('This account is not active. Please contact the administrator.');
  }

  // Success: clear the failure counter and any old lock.
  await User.updateOne({ _id: user._id }, { $set: { failedLogins: 0 }, $unset: { lockUntil: 1 } });
  return { token: signAccessToken(user), user: toPublicUser(user) };
}

// Atomic counter, so parallel wrong attempts are all counted.
async function recordFailedLogin(userId) {
  const updated = await User.findOneAndUpdate(
    { _id: userId },
    { $inc: { failedLogins: 1 } },
    { new: true, projection: { failedLogins: 1 } }
  );
  if (updated && updated.failedLogins >= MAX_FAILED_LOGINS) {
    await User.updateOne(
      { _id: userId, failedLogins: { $gte: MAX_FAILED_LOGINS } },
      { $set: { failedLogins: 0, lockUntil: new Date(Date.now() + LOCK_MINUTES * MINUTE) } }
    );
  }
}

// FR-1.6: always the same reply, so the endpoint cannot be used to find accounts.
export async function forgotPassword(email) {
  const user = await User.findOne({ email, status: ACCOUNT_STATUS.ACTIVE });
  if (!user) return;
  const { token, stored } = createOneTimeToken(RESET_TOKEN_MINUTES * MINUTE);
  await User.updateOne({ _id: user._id }, { $set: { resetToken: stored } });
  await sendEmail({ to: user.email, ...resetPasswordTemplate(user.name, token) });
}

// FR-1.6: set the new password. The link works once. Every existing session is
// ended by raising tokenVersion (D-19), and any login lock is cleared.
export async function resetPassword({ token, password }) {
  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
  const user = await User.findOneAndUpdate(
    { 'resetToken.hash': hashToken(token), 'resetToken.expiresAt': { $gt: new Date() } },
    {
      $set: { passwordHash, failedLogins: 0 },
      $unset: { resetToken: 1, lockUntil: 1 },
      $inc: { tokenVersion: 1 },
    },
    { new: true }
  );
  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired.');
}
