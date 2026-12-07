// modelVersions collection: trained models and their metrics
// (SDD Figure 4.21, FR-6.6, AI-1, AI-2). Written by Express from the metrics the AI
// service returns (decision D-3; see open item O-11).
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';

const { ObjectId } = mongoose.Schema.Types;

const metric = { type: Number, min: 0, max: 1 };

const modelVersionSchema = new mongoose.Schema({
  version: { type: String, required: true, unique: true, trim: true },
  filePath: { type: String, required: true },
  accuracy: metric,
  macroF1: metric,
  top3Accuracy: metric,
  sampleCount: { type: Number, min: 0 },
  isActive: { type: Boolean, default: false },
  trainedBy: { type: ObjectId, ref: 'User' },
  trainedAt: { type: Date, default: Date.now },
});

export const ModelVersion = mongoose.model(
  'ModelVersion',
  modelVersionSchema,
  COLLECTIONS.MODEL_VERSIONS
);
