// reviews collection: provider and shop reviews (SDD Table 4.6, Figure 4.21).
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';
import { REVIEW_TARGET, REVIEW_STATUS, values } from '../constants/enums.js';

const { ObjectId } = mongoose.Schema.Types;

function isProviderReview() {
  return this.targetType === REVIEW_TARGET.PROVIDER;
}
function isShopReview() {
  return this.targetType === REVIEW_TARGET.SHOP;
}

const reviewSchema = new mongoose.Schema(
  {
    reviewerId: { type: ObjectId, ref: 'User', required: true },
    targetType: { type: String, enum: values(REVIEW_TARGET), required: true },
    // A provider review names the provider and the completed job; a shop review names the shop.
    providerId: { type: ObjectId, ref: 'User', required: isProviderReview },
    shopId: { type: ObjectId, ref: 'Shop', required: isShopReview },
    // Present only for provider reviews. Never set to null, so the sparse unique
    // index keeps "one review per job" (BR-2) while shop reviews leave it out.
    jobId: { type: ObjectId, ref: 'JobRequest', required: isProviderReview },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: 'Rating must be a whole number' },
    },
    comment: { type: String, trim: true, maxlength: 500 },
    reply: {
      text: { type: String, trim: true, maxlength: 500 },
      at: { type: Date },
    },
    status: { type: String, enum: values(REVIEW_STATUS), default: REVIEW_STATUS.VISIBLE },
  },
  { timestamps: true }
);

reviewSchema.index({ jobId: 1 }, { unique: true, sparse: true });
reviewSchema.index({ providerId: 1 });
reviewSchema.index({ shopId: 1 });

export const Review = mongoose.model('Review', reviewSchema, COLLECTIONS.REVIEWS);
