const mongoose = require('mongoose');

const AirportSubSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, uppercase: true, trim: true, minlength: 3, maxlength: 3 },
    city: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    country: { type: String, default: 'India', trim: true },
  },
  { _id: false }
);

const RouteSchema = new mongoose.Schema(
  {
    originCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
    },
    destinationCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
    },
    origin: { type: AirportSubSchema, required: true },
    destination: { type: AirportSubSchema, required: true },
    searchText: { type: String, required: true, lowercase: true, trim: true },
    status: {
      type: String,
      enum: ['active', 'paused', 'error'],
      default: 'active',
      index: true,
    },
    discoveryHorizonDays: { type: Number, default: 60, min: 1 },
    trackingStartedAt: { type: Date, default: () => new Date(), immutable: true },
    lastScannedAt: { type: Date, default: null },
    lastSuccessfulCollectionAt: { type: Date, default: null },
    discoveredDatesCount: { type: Number, default: 0 },
    discoveredFlightsCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    collection: 'routes',
  }
);

// Prevent duplicate routes even under concurrent requests
RouteSchema.index({ originCode: 1, destinationCode: 1 }, { unique: true });
RouteSchema.index({ searchText: 1 });
RouteSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Route', RouteSchema);
