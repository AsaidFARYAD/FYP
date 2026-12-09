// reports collection: reported content and moderation results
// (SDD Figure 4.21, Figure 4.7). targetId points to a review, user profile, shop or job.
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';
import { REPORT_TARGET, REPORT_STATUS, values } from '../constants/enums.js';

const { ObjectId } = mongoose.Schema.Types;

const reportSchema = new mongoose.Schema(
  {
    reporterId: { type: ObjectId, ref: 'User', required: true },
    targetType: { type: String, enum: values(REPORT_TARGET), required: true },
    targetId: { type: ObjectId, required: true }, // polymorphic reference
    ownerId: { type: ObjectId, ref: 'User' }, // owner of the reported content (BR-10)
    reason: { type: String, required: true, trim: true, maxlength: 100 },
    details: { type: String, trim: true, maxlength: 1000 },
    status: { type: String, enum: values(REPORT_STATUS), default: REPORT_STATUS.OPEN },
    action: { type: String, trim: true, maxlength: 100 },
    handledBy: { type: ObjectId, ref: 'User' },
    handledAt: { type: Date },
  },
  { timestamps: true }
);

// The admin queue (by status, oldest first) and the BR-10 count (owner, upheld, last 30 days).
reportSchema.index({ status: 1, createdAt: 1 });
reportSchema.index({ ownerId: 1, status: 1, handledAt: -1 });
export const Report = mongoose.model('Report', reportSchema, COLLECTIONS.REPORTS);
