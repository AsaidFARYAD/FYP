// providerProfiles collection: provider details, verification and reputation
// (SDD Table 4.4, Figure 4.21). One profile per provider account (1:1).
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';
import { AVAILABILITY, VERIFICATION_STATUS, SERVICE_REQUEST_STATUS, values } from '../constants/enums.js';
import { pointSchema } from '../database/pointSchema.js';

const { ObjectId } = mongoose.Schema.Types;

const maxItems = (max) => ({
  validator: (arr) => !arr || arr.length <= max,
  message: `At most ${max} items are allowed`,
});

const verificationSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: values(VERIFICATION_STATUS),
      default: VERIFICATION_STATUS.UNVERIFIED,
    },
    // Paths inside private storage. Never sent to clients (SEC-5).
    cnicFront: { type: String, select: false },
    cnicBack: { type: String, select: false },
    note: { type: String, maxlength: 500 },
    reviewedBy: { type: ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { _id: false }
);

// A service the provider offers that is not in the list yet (D-82). One request at a time;
// the administrator adds it as a new category, matches it to an existing one, or rejects it.
const serviceRequestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    status: { type: String, enum: values(SERVICE_REQUEST_STATUS), default: SERVICE_REQUEST_STATUS.PENDING },
    note: { type: String, maxlength: 500 }, // the admin's reason when rejecting
    categoryId: { type: ObjectId, ref: 'Category' }, // the service it became, when approved
    requestedAt: { type: Date, default: Date.now },
    reviewedBy: { type: ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { _id: false }
);

const providerProfileSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: 'User', required: true, unique: true },
    // SDD allows 1 to 5. The minimum of 1 is checked when the profile is completed
    // (open item O-5: when the profile is created).
    categoryIds: { type: [{ type: ObjectId, ref: 'Category' }], validate: maxItems(5) },
    skills: { type: [{ type: String, trim: true }], validate: maxItems(10) },
    experienceYears: { type: Number, min: 0, max: 50 },
    bio: { type: String, maxlength: 1000 },
    workingHours: { type: String, maxlength: 100 },
    serviceLocation: { type: pointSchema, default: undefined },
    serviceRadiusKm: { type: Number, min: 1, max: 25, default: 10 },
    visitCharge: { type: Number, min: 0 },
    profilePhoto: { type: String },
    workPhotos: { type: [String], validate: maxItems(6) },
    availability: {
      type: String,
      enum: values(AVAILABILITY),
      default: AVAILABILITY.AVAILABLE,
    },
    verification: { type: verificationSchema, default: () => ({}) },
    serviceRequest: { type: serviceRequestSchema, default: undefined },
    ratingAvg: { type: Number, min: 0, max: 5, default: 0 },
    ratingCount: { type: Number, min: 0, default: 0 },
    acceptedJobs: { type: Number, min: 0, default: 0 },
    completedJobs: { type: Number, min: 0, default: 0 },
    providerCancellations: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

providerProfileSchema.index({ serviceLocation: '2dsphere' });
providerProfileSchema.index({ categoryIds: 1, 'verification.status': 1 });
// Admin queue of service requests, oldest first (D-82)
providerProfileSchema.index({ 'serviceRequest.status': 1, 'serviceRequest.requestedAt': 1 }, { sparse: true });

// Tp = completed / accepted (BR-4). A provider with no accepted jobs scores 0.
providerProfileSchema.methods.reliability = function reliability() {
  return this.acceptedJobs > 0 ? this.completedJobs / this.acceptedJobs : 0;
};

export const ProviderProfile = mongoose.model(
  'ProviderProfile',
  providerProfileSchema,
  COLLECTIONS.PROVIDER_PROFILES
);
