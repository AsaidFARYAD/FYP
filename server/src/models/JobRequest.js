// jobRequests collection: job requests and their life cycle
// (SDD Table 4.5, Figure 4.21, state diagram Figure 4.15).
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';
import { JOB_STATUS, JOB_VISIBILITY, values } from '../constants/enums.js';
import { pointSchema } from '../database/pointSchema.js';

const { ObjectId } = mongoose.Schema.Types;

const predictionItemSchema = new mongoose.Schema(
  {
    categoryId: { type: ObjectId, ref: 'Category' },
    confidence: { type: Number, min: 0, max: 1 },
  },
  { _id: false }
);

const statusChangeSchema = new mongoose.Schema(
  {
    status: { type: String, enum: values(JOB_STATUS), required: true },
    by: { type: ObjectId, ref: 'User' },
    reason: { type: String, maxlength: 300 },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const jobRequestSchema = new mongoose.Schema(
  {
    customerId: { type: ObjectId, ref: 'User', required: true },
    categoryId: { type: ObjectId, ref: 'Category', required: true },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    photos: {
      type: [String],
      validate: { validator: (a) => !a || a.length <= 3, message: 'At most 3 photos' },
    },
    location: { type: pointSchema, required: true },
    address: { type: String, trim: true, maxlength: 200 },
    // "Future date" (Table 4.5) is checked by the request validator, not here,
    // so that later status updates on old jobs still save.
    preferredAt: { type: Date },
    budgetMin: { type: Number, min: 0 },
    budgetMax: { type: Number, min: 0 },
    visibility: { type: String, enum: values(JOB_VISIBILITY), default: JOB_VISIBILITY.PUBLIC },
    directProviderId: { type: ObjectId, ref: 'User' },
    directRequestedAt: { type: Date }, // when the direct request was sent; 2-hour timeout (UC-08, D-42)
    status: { type: String, enum: values(JOB_STATUS), default: JOB_STATUS.OPEN },
    assignedProviderId: { type: ObjectId, ref: 'User' },
    acceptedOfferId: { type: ObjectId, ref: 'Offer' },
    finalPrice: { type: Number, min: 0 },
    aiPrediction: {
      top: { type: [predictionItemSchema], default: undefined },
      modelVersion: { type: String },
      changedByUser: { type: Boolean },
    },
    statusHistory: { type: [statusChangeSchema], default: [] }, // append only
    cancellation: {
      by: { type: ObjectId, ref: 'User' },
      reason: { type: String, maxlength: 300 },
    },
    completedAt: { type: Date },
    confirmedAt: { type: Date },
    expiresAt: { type: Date }, // created + jobExpiryDays (BR-5)
    isHidden: { type: Boolean, default: false }, // hidden by the administrator (FR-9.3, D-70)
  },
  { timestamps: true }
);

jobRequestSchema.path('budgetMax').validate(function budgetRange(value) {
  return value == null || this.budgetMin == null || value >= this.budgetMin;
}, 'budgetMax must be greater than or equal to budgetMin');

// Indexes of Table 4.9
jobRequestSchema.index({ location: '2dsphere' });
jobRequestSchema.index({ status: 1, categoryId: 1 });
jobRequestSchema.index({ customerId: 1, createdAt: -1 });
jobRequestSchema.index({ status: 1, expiresAt: 1 });

export const JobRequest = mongoose.model('JobRequest', jobRequestSchema, COLLECTIONS.JOB_REQUESTS);
