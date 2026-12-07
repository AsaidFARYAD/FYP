// GeoJSON Point sub-schema shared by users.location, providerProfiles.serviceLocation,
// jobRequests.location and shops.location (Figure 4.21, 2dsphere indexes).
// Coordinates are [longitude, latitude], the order MongoDB requires.
import mongoose from 'mongoose';

export const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], required: true, default: 'Point' },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (c) =>
          Array.isArray(c) &&
          c.length === 2 &&
          c[0] >= -180 && c[0] <= 180 &&
          c[1] >= -90 && c[1] <= 90,
        message: 'Coordinates must be [longitude, latitude]',
      },
    },
  },
  { _id: false }
);
