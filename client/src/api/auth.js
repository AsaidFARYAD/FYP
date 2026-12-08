// Calls to /api/auth and /api/users (docs/api/increment-1.md).
import { api } from './client.js';

export const register = (data) => api.post('/auth/register', data).then((r) => r.data);
export const login = (identifier, password) => api.post('/auth/login', { identifier, password }).then((r) => r.data);
export const verifyEmail = (token) => api.get('/auth/verify-email', { params: { token } }).then((r) => r.data);
export const resendVerification = (email) => api.post('/auth/resend-verification', { email }).then((r) => r.data);
export const forgotPassword = (email) => api.post('/auth/forgot', { email }).then((r) => r.data);
export const resetPassword = (token, password) => api.post('/auth/reset', { token, password }).then((r) => r.data);
export const fetchMe = () => api.get('/users/me').then((r) => r.data.user);
