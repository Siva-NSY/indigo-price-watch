const mongoose = require('mongoose');
const crypto = require('crypto');

const FlightSegmentSchema = new mongoose.Schema(
  {
    segmentOrder: { type: Number, required: true },
    airlineCode: { type: String, required: true, default: '6E' },
    flightNumber: { type: String, required: true, trim: true },
    originCode: { type: String, required: true, uppercase: true, trim: true },
    destinationCode: { type: String, required: true, uppercase: true, trim: true },
    departureTime: { type: String, required: true },
    arrivalTime: { type: String, required: true },
    durationMinutes: { type: Number, required: true },
    aircraft: { type: String, default: 'A320neo' },
  },
  { _id: false }
);

const FareSummarySchema = new mongoose.Schema(
  {
    currency: { type: String, default: 'INR' },
    fareType: { type: String, default: 'Saver' },
    passengerCount: { type: Number, default: 1 },
    taxIncluded: { type: Boolean, default: true },
    latestPrice: { type: Number, default: null },
    lowestPrice: { type: Number, default: null },
    highestPrice: { type: Number, default: null },
    initialPrice: { type: Number, default: null },
    absoluteChange: { type: Number, default: 0 },
    percentageChange: { type: Number, default: 0 },
    observationCount: { type: Number, default: 0 },
    firstObservedAt: { type: Date, default: null },
    lastObservedAt: { type: Date, default: null },
  },
  { _id: false }
);

const FlightInstanceSchema = new mongoose.Schema(
  {
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true, index: true },
    instanceKey: { type: String, required: true },
    airlineCode: { type: String, required: true, default: '6E' },
    airlineName: { type: String, required: true, default: 'IndiGo' },
    flightNumber: { type: String, required: true, trim: true },
    travelDate: { type: String, required: true }, // YYYY-MM-DD in IST
    travelDateObj: { type: Date, required: true },
    departureTime: { type: String, required: true }, // HH:mm IST
    arrivalTime: { type: String, required: true }, // HH:mm IST
    departureTimestamp: { type: Date, required: true },
    arrivalTimestamp: { type: Date, required: true },
    originCode: { type: String, required: true, uppercase: true, trim: true },
    destinationCode: { type: String, required: true, uppercase: true, trim: true },
    stops: { type: Number, required: true, default: 0 },
    durationMinutes: { type: Number, required: true },
    segments: { type: [FlightSegmentSchema], default: [] },
    currentAvailabilityStatus: {
      type: String,
      enum: ['available', 'unavailable', 'departed'],
      default: 'available',
    },
    sourceType: {
      type: String,
      enum: ['MOCK_PROVIDER', 'INDIGO_PARTNER_API'],
      default: 'MOCK_PROVIDER',
    },
    fareSummary: { type: FareSummarySchema, default: () => ({}) },
    firstDiscoveredAt: { type: Date, default: () => new Date(), immutable: true },
    lastSeenAt: { type: Date, default: () => new Date() },
  },
  {
    timestamps: true,
    collection: 'flight_instances',
  }
);

FlightInstanceSchema.index({ routeId: 1, instanceKey: 1 }, { unique: true });
FlightInstanceSchema.index({ routeId: 1, travelDate: 1, currentAvailabilityStatus: 1 });
FlightInstanceSchema.index({ routeId: 1, 'fareSummary.latestPrice': 1 });
FlightInstanceSchema.index({ travelDateObj: 1 });

/**
 * Generates a deterministic flight-instance identity incorporating:
 * - Route ID
 * - Travel date
 * - Flight number
 * - Departure & arrival time
 * - Stop count
 * - Ordered segment signature
 */
FlightInstanceSchema.statics.buildInstanceKey = function buildInstanceKey({
  routeId,
  travelDate,
  flightNumber,
  originCode,
  destinationCode,
  departureTime,
  arrivalTime,
  stops = 0,
  segments = [],
}) {
  const segmentSig =
    segments && segments.length > 0
      ? segments
          .map(
            (s) =>
              `${s.flightNumber}:${s.originCode}-${s.destinationCode}@${s.departureTime}-${s.arrivalTime}`
          )
          .join('|')
      : `${flightNumber}:${originCode}-${destinationCode}@${departureTime}-${arrivalTime}`;

  const canonical = [
    String(routeId),
    travelDate,
    flightNumber,
    originCode,
    destinationCode,
    departureTime,
    arrivalTime,
    String(stops),
    segmentSig,
  ].join('::');

  return crypto.createHash('sha256').update(canonical).digest('hex');
};

module.exports = mongoose.model('FlightInstance', FlightInstanceSchema);
