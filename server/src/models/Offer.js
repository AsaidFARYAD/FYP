// offers collection: provider offers on jobs (SDD Table 4.6, Figure 4.21).
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';
import { OFFER_STATUS, values } from '../constants/enums.js';

const { ObjectId } = mongoose.Schema.Types;

const offerSchema = new mongoose.Schema(
  {
    jobId: { type: ObjectId, ref: 'JobRequest', required: true },
    providerId: { type: ObjectId, ref: 'User', required: true },
    price: { type: Number, required: true, min: 0 },
    estimatedTime: { type: String, required: true, trim: true, maxlength: 50 },
    message: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: values(OFFER_STATUS), default: OFFER_STATUS.PENDING },
  },
  { timestamps: true }
);

// One offer per provider per job (BR-7), enforced by the database.
offerSchema.index({ jobId: 1, providerId: 1 }, { unique: true });

export const Offer = mongoose.model('Offer', offerSchema, COLLECTIONS.OFFERS);
