// messages collection: job messages between the user and the hired provider
// (SDD Figure 4.21, FR-8.3). Access is limited to the two job parties by the
// messages policy, not by this model.
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';

const { ObjectId } = mongoose.Schema.Types;

const messageSchema = new mongoose.Schema(
  {
    jobId: { type: ObjectId, ref: 'JobRequest', required: true },
    senderId: { type: ObjectId, ref: 'User', required: true },
    receiverId: { type: ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    readAt: { type: Date },
  },
  // createdAt is stored as "sentAt" (the class diagram's name, Figure 4.9).
  { timestamps: { createdAt: 'sentAt', updatedAt: false } }
);

messageSchema.index({ jobId: 1, sentAt: 1 });

export const Message = mongoose.model('Message', messageSchema, COLLECTIONS.MESSAGES);
