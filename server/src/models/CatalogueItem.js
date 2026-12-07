// catalogueItems collection: products and services of shops (SDD Table 4.7, Figure 4.21).
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';
import { CATALOGUE_ITEM_TYPE, values } from '../constants/enums.js';

const { ObjectId } = mongoose.Schema.Types;

const catalogueItemSchema = new mongoose.Schema(
  {
    shopId: { type: ObjectId, ref: 'Shop', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    type: { type: String, enum: values(CATALOGUE_ITEM_TYPE), required: true },
    price: { type: Number, min: 0 },
    picture: { type: String },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const CatalogueItem = mongoose.model(
  'CatalogueItem',
  catalogueItemSchema,
  COLLECTIONS.CATALOGUE_ITEMS
);
