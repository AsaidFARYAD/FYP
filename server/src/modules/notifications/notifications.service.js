// In-app notifications (FR-8.1, D-37): saved in the notifications collection and
// shown behind the bell with an unread count. With { email: true } the same message is
// also emailed (FR-8.2: hiring and job completion, D-65).
import { Notification, User } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { env } from '../../config/env.js';
import { sendEmail } from './email.service.js';

const LIST_SIZE = 30;

// Saves one notification for each user. A failure here must never undo the action
// that caused it (a job is still posted even if a notification cannot be saved).
export async function notify(userIds, { type, title, message, link, email = false }) {
  const unique = [...new Set(userIds.filter(Boolean).map(String))];
  if (unique.length === 0) return;
  let saved = [];
  try {
    saved = await Notification.insertMany(unique.map((userId) => ({ userId, type, title, message, link })));
  } catch (err) {
    console.error('Could not save notifications:', err.message);
  }
  if (email) {
    const sentTo = await emailUsers(unique, { title, message, link });
    const ids = saved.filter((n) => sentTo.includes(String(n.userId))).map((n) => n._id);
    if (ids.length) await Notification.updateMany({ _id: { $in: ids } }, { $set: { emailSent: true } });
  }
}

// FR-8.2. An email that cannot be sent is logged and never undoes the action.
// Returns the ids of the users who were emailed.
async function emailUsers(userIds, { title, message, link }) {
  const sentTo = [];
  const users = await User.find({ _id: { $in: userIds } }).select('name email').lean();
  const url = link ? `${env.clientOrigin}${link}` : env.clientOrigin;
  for (const user of users) {
    try {
      await sendEmail({
        to: user.email,
        subject: `Community Hub: ${title}`,
        text: `Hello ${user.name},\n\n${message}\n\nOpen: ${url}\n\nCommunity Hub`,
      });
      sentTo.push(String(user._id));
    } catch (err) {
      console.error('Could not send email:', err.message);
    }
  }
  return sentTo;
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
