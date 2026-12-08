// Calls to /api/users/me (FR-1.9).
import { api } from './client.js';

export const updateMe = (changes) => api.patch('/users/me', changes).then((r) => r.data.user);
// Returns { token, user }: the new token keeps this device signed in.
export const changePassword = (currentPassword, newPassword) =>
  api.patch('/users/me/password', { currentPassword, newPassword }).then((r) => r.data);
export const deactivateMe = (password) => api.patch('/users/me/deactivate', { password }).then((r) => r.data);
