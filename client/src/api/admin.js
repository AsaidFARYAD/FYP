// Administrator API (SDD Table 4.2, Module 9). Every call needs an admin token (SEC-4).
import { api } from './client.js';

// ---- Statistics (FR-9.5) ----
export async function fetchStats() {
  return (await api.get('/admin/stats')).data.stats;
}

// ---- Verification queue (FR-9.1) ----
export async function fetchVerifications(page = 1) {
  return (await api.get('/admin/verifications', { params: { page } })).data;
}
// A CNIC picture as a temporary browser address. The picture is fetched with the
// admin token, because an <img src> cannot send it (SEC-5). Call URL.revokeObjectURL
// when it is no longer shown.
export async function fetchCnicUrl(profileId, side) {
  const { data } = await api.get(`/admin/verifications/${profileId}/cnic/${side}`, { responseType: 'blob' });
  return URL.createObjectURL(data);
}
export async function decideVerification(profileId, decision, note) {
  return (await api.patch(`/admin/verifications/${profileId}`, { decision, ...(note && { note }) })).data.verification;
}

// ---- Service requests from providers (D-82) ----
export async function fetchServiceRequests() {
  return (await api.get('/admin/service-requests')).data;
}
// body: { decision: 'add', name, nameUrdu } | { decision: 'existing', categoryId } | { decision: 'reject', note }
export async function decideServiceRequest(profileId, body) {
  return (await api.patch(`/admin/service-requests/${profileId}`, body)).data.request;
}

// ---- Shop approval (FR-9.2) ----
export async function fetchAdminShops(status = 'pending', page = 1) {
  return (await api.get('/admin/shops', { params: { status, page } })).data;
}
export async function decideShop(shopId, action, note) {
  return (await api.patch(`/admin/shops/${shopId}`, { action, ...(note && { note }) })).data.shop;
}

// ---- Moderation (FR-9.3) ----
export async function fetchReports(status = 'open', page = 1) {
  return (await api.get('/admin/reports', { params: { status, page } })).data;
}
export async function decideReport(reportId, action, reason) {
  return (await api.patch(`/admin/reports/${reportId}`, { action, reason })).data.report;
}
export async function setContentHidden(type, id, action, reason) {
  return (await api.patch(`/admin/content/${type}/${id}`, { action, reason })).data.content;
}
export async function fetchUsers({ role, status, q, page = 1 } = {}) {
  const params = { page, ...(role && { role }), ...(status && { status }), ...(q && { q }) };
  return (await api.get('/admin/users', { params })).data;
}
export async function userAction(userId, action, reason) {
  return (await api.patch(`/admin/users/${userId}`, { action, reason })).data.user;
}

// ---- Categories (FR-9.4) ----
export async function fetchAdminCategories(type) {
  return (await api.get('/admin/categories', { params: type ? { type } : {} })).data.categories;
}
export async function createCategory(data) {
  return (await api.post('/admin/categories', data)).data.category;
}
export async function updateCategory(id, changes) {
  return (await api.patch(`/admin/categories/${id}`, changes)).data.category;
}
export async function mergeCategory(id, targetId, reason) {
  return (await api.post(`/admin/categories/${id}/merge`, { targetId, reason })).data.merged;
}

// ---- AI model (FR-6.6) ----
export async function fetchModelInfo() {
  return (await api.get('/admin/model')).data;
}
// Training can take a while: up to two minutes (D-73).
export async function retrainModel() {
  return (await api.post('/admin/model/retrain', null, { timeout: 130000 })).data.result;
}

// ---- Settings (AI-3) and the action log (FR-9.6) ----
export async function fetchSettings() {
  return (await api.get('/admin/settings')).data.settings;
}
export async function saveSettings(values) {
  return (await api.post('/admin/settings', values)).data.settings;
}
export async function fetchLogs(page = 1) {
  return (await api.get('/admin/logs', { params: { page } })).data;
}
