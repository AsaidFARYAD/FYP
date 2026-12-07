// notifications collection: in-app notifications (SDD Figure 4.21, FR-8.1).
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';

const { ObjectId } = mongoose.Schema.Types;

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: 'User', required: true },
    type: { type: String, required: true, trim: true, maxlength: 50 },
    title: { type: String, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    link: { type: String, trim: true, maxlength: 300 },
    isRead: { type: Boolean, default: false },
    emailSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Notification bell and unread count (Table 4.9)
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model(
  'Notification',
  notificationSchema,
  COLLECTIONS.NOTIFICATIONS
);
