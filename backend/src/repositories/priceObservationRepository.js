const PriceObservation = require('../models/PriceObservation');

/**
 * Inserts an immutable PriceObservation.
 * Idempotent: if an observation for the same flight, IST date, fareType, passengerCount,
 * and currency already exists (duplicate key error 11000), safely ignores without overwriting.
 */
async function insertObservationIdempotent(data) {
  try {
    const doc = await PriceObservation.create(data);
    return { inserted: true, duplicate: false, observation: doc.toObject() };
  } catch (err) {
    if (err && err.code === 11000) {
      return { inserted: false, duplicate: true, observation: null };
    }
    throw err;
  }
}

async function getHistoryForFlight(flightInstanceId, { startDate, endDate, fareType } = {}) {
  const filter = { flightInstanceId };
  if (fareType) {
    filter.fareType = fareType;
  }
  if (startDate || endDate) {
    filter.recordedAt = {};
    if (startDate) filter.recordedAt.$gte = startDate;
    if (endDate) filter.recordedAt.$lte = endDate;
  }

  return PriceObservation.find(filter).sort({ recordedAt: 1 }).lean();
}

module.exports = {
  insertObservationIdempotent,
  getHistoryForFlight,
};
