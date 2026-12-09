// Calls to /api/reviews and /api/reports (FR-7.1 to FR-7.6).
import { api } from './client.js';

// target: { providerId } (profile id) or { shopId }
export const fetchReviews = (target, page = 1) => api.get('/reviews', { params: { ...target, page } }).then((r) => r.data);
// target: { jobId } or { shopId }. The member's own review, or null.
export const fetchMyReview = (target) => api.get('/reviews/mine', { params: target }).then((r) => r.data.review);
export const fetchReceivedReviews = (page = 1) => api.get('/reviews/received', { params: { page } }).then((r) => r.data);

export const createReview = (review) => api.post('/reviews', review).then((r) => r.data.review);
export const updateReview = (id, changes) => api.patch(`/reviews/${id}`, changes).then((r) => r.data.review);
export const replyToReview = (id, text) => api.post(`/reviews/${id}/reply`, { text }).then((r) => r.data.review);

// targetType: 'review' | 'profile' | 'shop' | 'job'
export const sendReport = (report) => api.post('/reports', report).then((r) => r.data.report);
