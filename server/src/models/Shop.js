// shops collection: shop pages (SDD Table 4.7, Figure 4.21, state diagram Figure 4.17).
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';
import { SHOP_STATUS, PHONE_REGEX, values } from '../constants/enums.js';
import { pointSchema } from '../database/pointSchema.js';

const { ObjectId } = mongoose.Schema.Types;

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/; // 24-hour "HH:MM"

// The SDD gives {day, open, close} without a format. Day names and HH:MM are
// recorded as open item O-17 in docs/decisions-log.md.
const timingSchema = new mongoose.Schema(
  {
    day: { type: String, enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], required: true },
    open: { type: String, match: TIME_REGEX },
    close: { type: String, match: TIME_REGEX },
  },
  { _id: false }
);

const promotionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    endDate: { type: Date, required: true },
  },
  { _id: true }
);

const shopSchema = new mongoose.Schema(
  {
    ownerId: { type: ObjectId, ref: 'User', required: true },
    categoryId: { type: ObjectId, ref: 'Category', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500 },
    address: { type: String, trim: true, maxlength: 200 },
    location: { type: pointSchema, default: undefined },
    timings: {
      type: [timingSchema],
      validate: { validator: (a) => !a || a.length <= 7, message: 'At most 7 timing entries' },
    },
    phone: { type: String, match: [PHONE_REGEX, 'Phone must be in the format 03XXXXXXXXX'] },
    whatsapp: { type: String, match: [PHONE_REGEX, 'WhatsApp must be in the format 03XXXXXXXXX'] },
    logo: { type: String },
    photos: [{ type: String }],
    promotions: { type: [promotionSchema], default: [] },
    status: { type: String, enum: values(SHOP_STATUS), default: SHOP_STATUS.PENDING },
    reviewNote: { type: String, maxlength: 500 },
    ratingAvg: { type: Number, min: 0, max: 5, default: 0 },
    ratingCount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

shopSchema.index({ location: '2dsphere' });
shopSchema.index({ status: 1, categoryId: 1 });

export const Shop = mongoose.model('Shop', shopSchema, COLLECTIONS.SHOPS);
