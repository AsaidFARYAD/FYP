// categories collection: service and shop categories (SDD Figure 4.21, FR-9.4, USE-4).
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';
import { CATEGORY_TYPE, values } from '../constants/enums.js';

const { ObjectId } = mongoose.Schema.Types;

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 60 },
    nameUrdu: { type: String, trim: true, maxlength: 60 },
    type: { type: String, enum: values(CATEGORY_TYPE), required: true },
    keywords: [{ type: String, trim: true, lowercase: true }],
    relatedIds: [{ type: ObjectId, ref: 'Category' }],
    isActive: { type: Boolean, default: true },
    mergedInto: { type: ObjectId, ref: 'Category' },
  },
  { timestamps: true }
);

export const Category = mongoose.model('Category', categorySchema, COLLECTIONS.CATEGORIES);
