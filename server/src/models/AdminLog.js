// adminLogs collection: audit trail of administrator actions (SDD Figure 4.21, FR-9.6).
// Entries are only ever inserted, never edited.
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';

const { ObjectId } = mongoose.Schema.Types;

const adminLogSchema = new mongoose.Schema(
  {
    adminId: { type: ObjectId, ref: 'User', required: true },
    action: { type: String, required: true, trim: true, maxlength: 100 },
    targetType: { type: String, trim: true, maxlength: 50 },
    targetId: { type: ObjectId },
    reason: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

adminLogSchema.index({ createdAt: -1 });

export const AdminLog = mongoose.model('AdminLog', adminLogSchema, COLLECTIONS.ADMIN_LOGS);
