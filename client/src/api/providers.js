// Calls to /api/providers (FR-1.7, FR-1.8, FR-2.5).
import { api } from './client.js';

// The own profile, or null before the first save (D-29).
export const fetchMyProfile = () => api.get('/providers/me').then((r) => r.data.profile);
export const saveMyProfile = (profile) => api.put('/providers/me', profile).then((r) => r.data.profile);
export const fetchPublicProfile = (id) => api.get(`/providers/${id}`).then((r) => r.data.profile);
// FR-4.4: 'available' | 'busy' | 'off'
export const setAvailability = (availability) =>
  api.patch('/providers/me/availability', { availability }).then((r) => r.data.profile);

// FR-4.5: this month's jobs, reviews and reliability.
export const fetchMonthlySummary = () => api.get('/providers/me/summary').then((r) => r.data.summary);

// Files are sent as multipart form data. Field names match the server routes.
function formWith(field, files) {
  const form = new FormData();
  for (const file of files) form.append(field, file);
  return form;
}

export const uploadProfilePhoto = (file) =>
  api.post('/providers/me/photo', formWith('photo', [file])).then((r) => r.data.profile);
export const uploadWorkPhotos = (files) =>
  api.post('/providers/me/work-photos', formWith('photos', files)).then((r) => r.data.profile);
// url is like /uploads/providers/<fileName>
export const deleteWorkPhoto = (url) =>
  api.delete(`/providers/me/work-photos/${url.split('/').pop()}`).then((r) => r.data.profile);

export function requestVerification(cnicFront, cnicBack) {
  const form = new FormData();
  form.append('cnicFront', cnicFront);
  form.append('cnicBack', cnicBack);
  return api.post('/providers/me/verification', form).then((r) => r.data.verification);
}
