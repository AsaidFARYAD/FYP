// Calls to /api/jobs and /api/offers (FR-3.1 to FR-3.8, FR-4.1 to FR-4.3, FR-6.1 to FR-6.4).
import { api } from './client.js';

// Posting a job. With photos the form is sent as multipart data; every field is text
// there, which the server converts (D-47). Without photos it is plain JSON.
// Answers { job, recommended } (Fig. 4.12, D-54).
export function postJob(job, photos = []) {
  if (photos.length === 0) return api.post('/jobs', job).then((r) => r.data);
  const form = new FormData();
  for (const [key, value] of Object.entries(job)) {
    if (value !== undefined && value !== null && value !== '') form.append(key, String(value));
  }
  for (const photo of photos) form.append('photos', photo);
  return api.post('/jobs', form).then((r) => r.data);
}

// FR-6.1, FR-6.2: { predictions: [{ categoryId, name, nameUrdu, confidence }], threshold, confident }.
// Fails with 503 when the AI service is not available (D-55).
export const predictCategory = (text) => api.post('/jobs/predict', { text }).then((r) => r.data);

// FR-6.3, FR-6.4: { rankedBy: 'ai' | 'fallback' | null, providers: [...] } while the job is Open.
export const fetchRecommendations = (jobId) => api.get(`/jobs/${jobId}/recommendations`).then((r) => r.data);

// A user gets { jobs }; a provider gets { directRequests, offers, jobs } (D-47).
export const fetchMyJobs = () => api.get('/jobs').then((r) => r.data);
export const fetchMatchingJobs = () => api.get('/jobs/matching').then((r) => r.data);
export const fetchJob = (id) => api.get(`/jobs/${id}`).then((r) => r.data.job);

export const fetchOffers = (jobId) => api.get(`/jobs/${jobId}/offers`).then((r) => r.data.offers);
export const sendOffer = (jobId, offer) => api.post(`/jobs/${jobId}/offers`, offer).then((r) => r.data.offer);
export const acceptOffer = (offerId) => api.patch(`/offers/${offerId}/accept`).then((r) => r.data.job);

export const sendDirectRequest = (jobId, profileId) =>
  api.post(`/jobs/${jobId}/direct-request`, { profileId }).then((r) => r.data.job);
// action: 'accept' | 'decline' (provider) or 'makePublic' (customer)
export const answerDirectRequest = (jobId, action) =>
  api.patch(`/jobs/${jobId}/direct-request`, { action }).then((r) => r.data);

// action: 'start' | 'complete' | 'confirm' | 'cancel'
export const changeJobStatus = (jobId, change) =>
  api.patch(`/jobs/${jobId}/status`, change).then((r) => r.data.job);

// FR-8.3: messages between the customer and the hired provider.
export const fetchMessages = (jobId) => api.get(`/jobs/${jobId}/messages`).then((r) => r.data);
export const sendMessage = (jobId, text) => api.post(`/jobs/${jobId}/messages`, { text }).then((r) => r.data.message);
