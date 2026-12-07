// users collection: accounts of all four roles (SDD Table 4.3, Figure 4.21).
import mongoose from 'mongoose';
import { COLLECTIONS } from '../constants/collections.js';
import { ROLES, ACCOUNT_STATUS, PHONE_REGEX, values } from '../constants/enums.js';
import { pointSchema } from '../database/pointSchema.js';

// Time-limited token, stored only as a hash (email verification, password reset).
const tokenSchema = new mongoose.Schema(
  { hash: { type: String }, expiresAt: { type: Date } },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 60 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 100,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'],
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [PHONE_REGEX, 'Phone must be in the format 03XXXXXXXXX'],
    },
    // bcrypt hash (SEC-1). select:false so it is never returned by accident (SDD 4.9.3).
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: values(ROLES), required: true },
    area: { type: String, required: true, trim: true, maxlength: 60 },
    location: { type: pointSchema, default: undefined },
    emailVerified: { type: Boolean, default: false },
    emailToken: { type: tokenSchema, select: false },
    resetToken: { type: tokenSchema, select: false },
    status: { type: String, enum: values(ACCOUNT_STATUS), default: ACCOUNT_STATUS.ACTIVE },
    failedLogins: { type: Number, default: 0, min: 0, max: 5 },
    lockUntil: { type: Date },
    // Increased on block/suspend to revoke every issued JWT at once (SEC-2).
    tokenVersion: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

userSchema.index({ location: '2dsphere' });

export const User = mongoose.model('User', userSchema, COLLECTIONS.USERS);
