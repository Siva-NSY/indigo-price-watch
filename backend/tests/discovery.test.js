const request = require('supertest');
const { createApp } = require('../src/app');
const { discoverRouteFlights } = require('../src/services/discoveryService');
const MockFlightProvider = require('../src/providers/flightData/MockFlightProvider');
const IndigoProvider = require('../src/providers/flightData/IndigoProvider');
const FlightInstance = require('../src/models/FlightInstance');
const Route = require('../src/models/Route');

describe('Flight Data Provider & Route Discovery (Phase 4)', () => {
  const app = createApp();

  test('IndigoProvider refuses to operate without authorized partner credentials', async () => {
    const provider = new IndigoProvider({});
    expect(provider.isConfigured()).toBe(false);
    await expect(provider.searchFlights('HYD', 'PAT', '2026-12-20')).rejects.toMatchObject({
      code: 'PROVIDER_NOT_CONFIGURED',
      statusCode: 503,
    });
  });

  test('discoverRouteFlights discovers all upcoming dates and flight instances without duplicating on re-scan', async () => {
    const routeRes = await request(app)
      .post('/api/routes')
      .send({ originCode: 'HYD', destinationCode: 'PAT' });
    const routeId = routeRes.body.data.route._id;

    const mockProvider = new MockFlightProvider({ maxBookableDays: 5 });

    const firstScan = await discoverRouteFlights(routeId, {
      provider: mockProvider,
      maxDays: 5,
    });

    expect(firstScan.skipped).toBe(false);
    expect(firstScan.discoveredDates).toBe(5);
    // MockFlightProvider generates 4 flights per day (3 nonstop + 1 connecting)
    expect(firstScan.discoveredFlights).toBe(20);

    // Re-running discovery for the same dates updates lastSeenAt without duplicating instances
    const secondScan = await discoverRouteFlights(routeId, {
      provider: mockProvider,
      maxDays: 5,
    });

    expect(secondScan.discoveredFlights).toBe(20);
    expect(await FlightInstance.countDocuments({ routeId })).toBe(20);

    const updatedRoute = await Route.findById(routeId).lean();
    expect(updatedRoute.discoveredDatesCount).toBe(5);
    expect(updatedRoute.discoveredFlightsCount).toBe(20);
    expect(updatedRoute.lastScannedAt).toBeTruthy();
  });
});
