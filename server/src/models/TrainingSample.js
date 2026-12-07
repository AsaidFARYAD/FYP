// trainingSamples collection: labelled job texts for the classifier
// (SDD Figure 4.21, Section 3.9, FR-6.5).
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';
import { SAMPLE_LANGUAGE, SAMPLE_SOURCE, values } from '../constants/enums.js';

const { ObjectId } = mongoose.Schema.Types;

const trainingSampleSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    categoryId: { type: ObjectId, ref: 'Category', required: true, index: true },
    language: { type: String, enum: values(SAMPLE_LANGUAGE) },
    source: { type: String, enum: values(SAMPLE_SOURCE), required: true },
  },
  { timestamps: true }
);

export const TrainingSample = mongoose.model(
  'TrainingSample',
  trainingSampleSchema,
  COLLECTIONS.TRAINING_SAMPLES
);
