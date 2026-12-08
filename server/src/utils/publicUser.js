import { fromGeoPoint } from './geo.js';

// The fields of a user that may be returned to that same user.
// Never includes passwordHash, tokens, failedLogins or tokenVersion.
export function toPublicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    area: user.area,
    location: fromGeoPoint(user.location), // { lat, lng } or null (D-30)
    emailVerified: user.emailVerified,
    status: user.status,
    createdAt: user.createdAt,
  };
}
