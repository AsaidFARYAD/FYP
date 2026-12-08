// Own-account rules (FR-1.9): edit details, change password, deactivate.
// The account always comes from the token, never from an id in the URL.
import bcrypt from 'bcrypt';
import { User } from '../../models/index.js';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { signAccessToken } from '../../utils/jwt.js';
import { toPublicUser } from '../../utils/publicUser.js';
import { toGeoPoint } from '../../utils/geo.js';
import { ACCOUNT_STATUS } from '../../constants/enums.js';

export async function getMe(userId) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('Account not found.');
  return toPublicUser(user);
}

// PATCH /api/users/me: name, phone, area and home location (D-30).
export async function updateMe(userId, { name, phone, area, location }) {
  if (phone && (await User.exists({ phone, _id: { $ne: userId } }))) {
    throw ApiError.conflict('Phone number already used.', { phone: 'This phone number is already registered.' });
  }
  const changes = {
    ...(name !== undefined && { name }),
    ...(phone !== undefined && { phone }),
    ...(area !== undefined && { area }),
    ...(location && { location: toGeoPoint(location) }),
  };
  const user = await User.findByIdAndUpdate(userId, { $set: changes }, { new: true, runValidators: true });
  if (!user) throw ApiError.notFound('Account not found.');
  return toPublicUser(user);
}

// Loads the account with its password hash and checks the password the member typed.
async function checkPassword(userId, password, field) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw ApiError.notFound('Account not found.');
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    throw ApiError.badRequest('The password is not correct.', { [field]: 'The password is not correct.' });
  }
  return user;
}

// PATCH /api/users/me/password. Other devices are logged out (tokenVersion goes up,
// as after a reset, D-19); this device gets a new token so it stays logged in.
export async function changePassword(userId, { currentPassword, newPassword }) {
  await checkPassword(userId, currentPassword, 'currentPassword');
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { passwordHash: await bcrypt.hash(newPassword, env.bcryptSaltRounds) }, $inc: { tokenVersion: 1 } },
    { new: true }
  );
  return { token: signAccessToken(user), user: toPublicUser(user) };
}

// PATCH /api/users/me/deactivate. The account can no longer log in, every session
// ends, and a provider's profile disappears from search (search shows active accounts only).
export async function deactivate(userId, { password }) {
  await checkPassword(userId, password, 'password');
  await User.updateOne(
    { _id: userId },
    { $set: { status: ACCOUNT_STATUS.DEACTIVATED }, $inc: { tokenVersion: 1 } }
  );
}
