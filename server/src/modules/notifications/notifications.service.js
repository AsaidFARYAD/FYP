// In-app notifications (FR-8.1, D-37): saved in the notifications collection and
// shown behind the bell with an unread count. Email notifications (FR-8.2) come in
// Increment 5.
import { Notification } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';

const LIST_SIZE = 30;

// Saves one notification for each user. A failure here must never undo the action
// that caused it (a job is still posted even if a notification cannot be saved).
export async function notify(userIds, { type, title, message, link }) {
  const unique = [...new Set(userIds.filter(Boolean).map(String))];
  if (unique.length === 0) return;
  try {
    await Notification.insertMany(unique.map((userId) => ({ userId, type, title, message, link })));
  } catch (err) {
    console.error('Could not save notifications:', err.message);
  }
}

// GET /api/notifications: the newest notifications and the unread count.
export async function listMine(userId) {
  const [items, unreadCount] = await Promise.all([
    Notification.find({ userId }).sort({ createdAt: -1 }).limit(LIST_SIZE).lean(),
    Notification.countDocuments({ userId, isRead: false }),
  ]);
  return {
    unreadCount,
    notifications: items.map((n) => ({
      id: String(n._id),
      type: n.type,
      title: n.title ?? '',
      message: n.message,
      link: n.link ?? null,
      isRead: n.isRead,
      createdAt: n.createdAt,
    })),
  };
}

// PATCH /api/notifications/:id/read. Only the owner's own notification can be marked.
export async function markRead(userId, id) {
  const result = await Notification.updateOne({ _id: id, userId }, { $set: { isRead: true } });
  if (result.matchedCount === 0) throw ApiError.notFound('Notification not found.');
}

// PATCH /api/notifications/read-all
export async function markAllRead(userId) {
  await Notification.updateMany({ userId, isRead: false }, { $set: { isRead: true } });
}
