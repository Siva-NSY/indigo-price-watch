const request = require('supertest');
const { createApp } = require('../src/app');
const { collectRoutePrices } = require('../src/services/priceCollectionService');
const MockFlightProvider = require('../src/providers/flightData/MockFlightProvider');
const FlightInstance = require('../src/models/FlightInstance');
const PriceObservation = require('../src/models/PriceObservation');

describe('Time-Range Filtering & Empty States (Phase 8)', () => {
  const app = createApp();

  test('Returns empty observations cleanly when a flight has no price observations yet', async () => {
    const routeRes = await request(app)
      .post('/api/routes')
      .send({ originCode: 'HYD', destinationCode: 'GOI' });
    const routeId = routeRes.body.data.route._id;

    const flight = await FlightInstance.create({
      routeId,
      instanceKey: 'empty-flight-key-1',
      flightNumber: '6E999',
      travelDate: '2027-01-15',
      travelDateObj: new Date('2027-01-15T00:00:00+05:30'),
      departureTime: '09:00',
      arrivalTime: '10:30',
      departureTimestamp: new Date('2027-01-15T09:00:00+05:30'),
      arrivalTimestamp: new Date('2027-01-15T10:30:00+05:30'),
      originCode: 'HYD',
      destinationCode: 'GOI',
      stops: 0,
      durationMinutes: 90,
    });

    const hist = await request(app).get(`/api/flights/${flight._id}/history?range=1M`);
    expect(hist.status).toBe(200);
    expect(hist.body.data.observations).toEqual([]);
    expect(hist.body.data.periodStats.observationCount).toBe(0);
    expect(hist.body.data.periodStats.latestPrice).toBeNull();
  });

  test('Supports 3D, 1W, 1M, 2M, 3M, 6M, 1Y, ALL and custom date ranges accurately', async () => {
    const routeRes = await request(app)
      .post('/api/routes')
      .send({ originCode: 'BOM', destinationCode: 'DEL' });
    const routeId = routeRes.body.data.route._id;

    const now = new Date();
    // Record observations at offsets: 200d ago, 100d ago, 45d ago, 20d ago, 5d ago, 1d ago
    const offsets = [200, 100, 45, 20, 5, 1];
    for (const daysAgo of offsets) {
      const d = new Date(now.getTime() - daysAgo * 86400000);
      const obsDate = d.toISOString().slice(0, 10);
      await collectRoutePrices(routeId, {
        provider: new MockFlightProvider({ maxBookableDays: 1, observationDateOverride: obsDate }),
        maxDays: 1,
        observationDate: obsDate,
        recordedAt: d,
        jobId: `job-${daysAgo}`,
      });
    }

    const flight = await FlightInstance.findOne({ routeId }).lean();
    expect(await PriceObservation.countDocuments({ flightInstanceId: flight._id })).toBe(6);

    const checkRange = async (range, expectedCount) => {
      const res = await request(app).get(`/api/flights/${flight._id}/history?range=${range}`);
      expect(res.status).toBe(200);
      expect(res.body.data.range).toBe(range);
      expect(res.body.data.observations).toHaveLength(expectedCount);
    };

    await checkRange('3D', 1); // 1d ago
    await checkRange('1W', 2); // 5d, 1d
    await checkRange('1M', 3); // 20d, 5d, 1d
    await checkRange('2M', 4); // 45d, 20d, 5d, 1d
    await checkRange('3M', 4); // 45d, 20d, 5d, 1d
    await checkRange('6M', 5); // 100d, 45d, 20d, 5d, 1d
    await checkRange('1Y', 6); // all 6
    await checkRange('ALL', 6); // all 6

    const fromDate = new Date(now.getTime() - 50 * 86400000).toISOString().slice(0, 10);
    const toDate = new Date(now.getTime() - 10 * 86400000).toISOString().slice(0, 10);
    const customRes = await request(app).get(
      `/api/flights/${flight._id}/history?from=${fromDate}&to=${toDate}`
    );
    expect(customRes.status).toBe(200);
    expect(customRes.body.data.range).toBe('CUSTOM');
    expect(customRes.body.data.observations).toHaveLength(2); // 45d and 20d ago
  });
});
