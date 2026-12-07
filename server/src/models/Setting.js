// settings collection: a single document of business-rule values and AI weights
// (SDD Figure 4.21, AI-3, BR-1 to BR-10). Defaults are the SDD values.
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';

const { ObjectId } = mongoose.Schema.Types;

const weight = (value) => ({ type: Number, min: 0, max: 1, default: value });

const settingSchema = new mongoose.Schema(
  {
    // Matching-score weights of Equation 2.1
    weights: {
      w1: weight(0.35), // skill match
      w2: weight(0.25), // distance
      w3: weight(0.2), // rating
      w4: weight(0.1), // reliability
      w5: weight(0.1), // availability
    },
    confidenceThreshold: { type: Number, min: 0, max: 1, default: 0.6 }, // FR-6.2
    defaultRadiusKm: { type: Number, min: 1, default: 10 }, // BR-8
    dMaxKm: { type: Number, min: 1, default: 10 },
    jobExpiryDays: { type: Number, min: 1, default: 7 }, // BR-5
    autoConfirmHours: { type: Number, min: 1, default: 48 }, // BR-6
    reviewWindowDays: { type: Number, min: 1, default: 14 }, // BR-2
    directTimeoutHours: { type: Number, min: 1, default: 2 }, // UC-08
    reportThreshold: { type: Number, min: 1, default: 3 }, // BR-10
    reportWindowDays: { type: Number, min: 1, default: 30 }, // BR-10
    updatedBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const Setting = mongoose.model('Setting', settingSchema, COLLECTIONS.SETTINGS);
