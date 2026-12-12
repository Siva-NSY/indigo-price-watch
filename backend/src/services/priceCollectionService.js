const routeRepository = require('../repositories/routeRepository');
const priceObservationRepository = require('../repositories/priceObservationRepository');
const { discoverRouteFlights } = require('./discoveryService');
const analyticsService = require('../analytics/analyticsService');
const { getISTDateString } = require('../utils/time');
const logger = require('../utils/logger');

/**
 * Collects and stores immutable price observations for all upcoming flights of a route.
 * Idempotent per (flightInstanceId, observationDate, fareType, passengerCount, currency).
 */
async function collectRoutePrices(routeId, options = {}) {
  const startMs = Date.now();
  const route = await routeRepository.findById(routeId);
  if (!route) {
    throw new Error(`Route ${routeId} not found during price collection`);
  }

  if (route.status === 'paused' && !options.force) {
    return { skipped: true, reason: 'Route is paused' };
  }

  const observationDate = options.observationDate || getISTDateString();
  const recordedAt = options.recordedAt || new Date();
  const collectionJobId = options.jobId || `manual-${observationDate}-${Date.now()}`;

  // Step 1: Discover/refresh upcoming dates & flight instances from provider
  const discovery = await discoverRouteFlights(route._id, {
    provider: options.provider,
    maxDays: options.maxDays,
    force: options.force,
  });

  if (discovery.skipped) {
    return { skipped: true, reason: discovery.reason };
  }

  let insertedCount = 0;
  let duplicateCount = 0;

  // Step 2: Insert immutable PriceObservation for every matched flight instance
  for (const [, flights] of discovery.discoveredByDate.entries()) {
    for (const { flightDoc, quote } of flights) {
      if (!quote || quote.price === null || quote.price === undefined) {
        continue;
      }

      const result = await priceObservationRepository.insertObservationIdempotent({
        flightInstanceId: flightDoc._id,
        routeId: route._id,
        price: quote.price,
        currency: quote.currency || 'INR',
        fareType: quote.fareType || 'Saver',
        passengerCount: quote.passengerCount || 1,
        taxIncluded: quote.taxIncluded !== undefined ? quote.taxIncluded : true,
        recordedAt,
        observationDate,
        source: quote.source || flightDoc.sourceType || 'MOCK_PROVIDER',
        collectionJobId: String(collectionJobId),
        availabilityStatus: quote.availabilityStatus || 'available',
      });

      if (result.inserted) insertedCount += 1;
      else if (result.duplicate) duplicateCount += 1;
    }
  }

  // Step 3: Update aggregated fare summaries on FlightInstances
  await analyticsService.updateRouteFlightSummaries(route._id);

  // Step 4: Mark route lastSuccessfulCollectionAt
  await routeRepository.updateRouteMetrics(route._id, {
    lastSuccessfulCollectionAt: recordedAt,
    status: 'active',
  });

  const durationMs = Date.now() - startMs;
  logger.info('Completed route price collection', {
    routeId: String(route._id),
    corridor: `${route.originCode}-${route.destinationCode}`,
    observationDate,
    insertedCount,
    duplicateCount,
    durationMs,
  });

  return {
    skipped: false,
    routeId: String(route._id),
    observationDate,
    insertedCount,
    duplicateCount,
    discoveredDates: discovery.discoveredDates,
    discoveredFlights: discovery.discoveredFlights,
    durationMs,
  };
}

module.exports = {
  collectRoutePrices,
};
