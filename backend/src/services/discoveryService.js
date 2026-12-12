const routeRepository = require('../repositories/routeRepository');
const flightRepository = require('../repositories/flightRepository');
const { getFlightDataProvider } = require('../providers/flightData');
const { getISTDateString } = require('../utils/time');
const logger = require('../utils/logger');

/**
 * Discovers all upcoming bookable travel dates and flight instances for a route.
 * Never hardcodes a fixed 30/60-day ceiling — respects route.discoveryHorizonDays
 * and whatever maximum bookable dates the flight-data provider exposes.
 */
async function discoverRouteFlights(routeId, options = {}) {
  const route = await routeRepository.findById(routeId);
  if (!route) {
    throw new Error(`Route ${routeId} not found during discovery`);
  }

  if (route.status === 'paused' && !options.force) {
    return { skipped: true, reason: 'Route is paused', discoveredFlights: 0, discoveredDates: 0 };
  }

  const provider = options.provider || getFlightDataProvider();
  const todayIST = getISTDateString();

  const travelDates = await provider.getAvailableTravelDates(
    route.originCode,
    route.destinationCode,
    {
      fromDate: todayIST,
      maxDays: options.maxDays || route.discoveryHorizonDays || undefined,
    }
  );

  let upsertedCount = 0;
  const discoveredByDate = new Map();

  for (const travelDate of travelDates) {
    const flights = await provider.searchFlights(
      route.originCode,
      route.destinationCode,
      travelDate
    );

    const seenKeys = [];
    const upsertedFlights = [];

    for (const flightData of flights) {
      const doc = await flightRepository.upsertFlightInstance(route._id, flightData);
      seenKeys.push(doc.instanceKey);
      upsertedFlights.push({ flightDoc: doc, quote: flightData.quote });
      upsertedCount += 1;
    }

    await flightRepository.markMissingAsUnavailable(route._id, travelDate, seenKeys);
    discoveredByDate.set(travelDate, upsertedFlights);
  }

  const coverage = await flightRepository.countRouteCoverage(route._id);

  await routeRepository.updateRouteMetrics(route._id, {
    lastScannedAt: new Date(),
    discoveredDatesCount: coverage.discoveredDatesCount,
    discoveredFlightsCount: coverage.discoveredFlightsCount,
  });

  logger.info('Completed route discovery', {
    routeId: String(route._id),
    corridor: `${route.originCode}-${route.destinationCode}`,
    datesScanned: travelDates.length,
    upsertedCount,
  });

  return {
    skipped: false,
    route,
    travelDates,
    discoveredByDate,
    discoveredDates: coverage.discoveredDatesCount,
    discoveredFlights: coverage.discoveredFlightsCount,
  };
}

module.exports = {
  discoverRouteFlights,
};
