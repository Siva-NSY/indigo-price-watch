const mongoose = require('mongoose');

const PriceObservationSchema = new mongoose.Schema(
  {
    flightInstanceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FlightInstance',
      required: true,
      immutable: true,
    },
    routeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: true,
      immutable: true,
    },
    price: { type: Number, required: true, min: 0, immutable: true },
    currency: { type: String, required: true, default: 'INR', immutable: true },
    fareType: { type: String, required: true, default: 'Saver', immutable: true },
    passengerCount: { type: Number, required: true, default: 1, immutable: true },
    taxIncluded: { type: Boolean, required: true, default: true, immutable: true },
    recordedAt: { type: Date, required: true, default: () => new Date(), immutable: true },
    observationDate: { type: String, required: true, immutable: true }, // YYYY-MM-DD in IST
    source: {
      type: String,
      enum: ['MOCK_PROVIDER', 'INDIGO_PARTNER_API'],
      required: true,
      immutable: true,
    },
    collectionJobId: { type: String, required: true, immutable: true },
    availabilityStatus: {
      type: String,
      enum: ['available', 'sold_out'],
      default: 'available',
      immutable: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'price_observations',
  }
);

// Chronological history queries for one flight instance & date-range scans
PriceObservationSchema.index({ flightInstanceId: 1, recordedAt: 1 });
PriceObservationSchema.index({ routeId: 1, observationDate: 1 });

// Idempotency: prevent duplicate observations for the same flight, IST collection day, fareType, passengerCount, currency
PriceObservationSchema.index(
  { flightInstanceId: 1, observationDate: 1, fareType: 1, passengerCount: 1, currency: 1 },
  { unique: true }
);

module.exports = mongoose.model('PriceObservation', PriceObservationSchema);
