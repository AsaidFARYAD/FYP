// Calls to /api/notifications (FR-8.1, D-37).
import { api } from './client.js';

export const fetchNotifications = () => api.get('/notifications').then((r) => r.data); // { unreadCount, notifications }
export const markNotificationRead = (id) => api.patch(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => api.patch('/notifications/read-all');
