const request = require('supertest');
const { createApp } = require('../src/app');
const { collectRoutePrices } = require('../src/services/priceCollectionService');
const MockFlightProvider = require('../src/providers/flightData/MockFlightProvider');
const FlightInstance = require('../src/models/FlightInstance');
const PriceObservation = require('../src/models/PriceObservation');

describe('Price Collection, History & Analytics (Phase 6)', () => {
  const app = createApp();

  test('Multi-day collection appends immutable observations and prevents duplicate same-day records', async () => {
    const routeRes = await request(app)
      .post('/api/routes')
      .send({ originCode: 'HYD', destinationCode: 'PAT' });
    const routeId = routeRes.body.data.route._id;

    // Simulate Day 1 (10 days ago) -> Day 10 (today) using MockFlightProvider with observationDateOverride
    const now = new Date();
    const dates = [];
    for (let i = 9; i >= 0; i -= 1) {
      const d = new Date(now.getTime() - i * 86400000);
      dates.push({
        recordedAt: d,
        observationDate: d.toISOString().slice(0, 10),
      });
    }

    for (const day of dates) {
      const provider = new MockFlightProvider({
        maxBookableDays: 3,
        observationDateOverride: day.observationDate,
      });
      const res = await collectRoutePrices(routeId, {
        provider,
        maxDays: 3,
        observationDate: day.observationDate,
        recordedAt: day.recordedAt,
        jobId: `job-${day.observationDate}`,
      });
      expect(res.insertedCount).toBe(12); // 3 days * 4 flights
      expect(res.duplicateCount).toBe(0);
    }

    // Re-running collection for today must be idempotent (0 inserted, 12 duplicates)
    const today = dates[dates.length - 1];
    const dupRun = await collectRoutePrices(routeId, {
      provider: new MockFlightProvider({
        maxBookableDays: 3,
        observationDateOverride: today.observationDate,
      }),
      maxDays: 3,
      observationDate: today.observationDate,
      recordedAt: today.recordedAt,
      jobId: `job-${today.observationDate}-retry`,
    });
    expect(dupRun.insertedCount).toBe(0);
    expect(dupRun.duplicateCount).toBe(12);

    const flights = await FlightInstance.find({ routeId }).lean();
    expect(flights).toHaveLength(12);

    const targetFlight = flights[0];
    const totalObs = await PriceObservation.countDocuments({ flightInstanceId: targetFlight._id });
    expect(totalObs).toBe(10);

    // Selecting 1M when only 10 days exist returns strictly 10 observations (never fabricated)
    const hist1M = await request(app).get(`/api/flights/${targetFlight._id}/history?range=1M`);
    expect(hist1M.status).toBe(200);
    expect(hist1M.body.data.range).toBe('1M');
    expect(hist1M.body.data.observations).toHaveLength(10);

    // Selecting 3D returns only the observations inside the last 3 days
    const hist3D = await request(app).get(`/api/flights/${targetFlight._id}/history?range=3D`);
    expect(hist3D.status).toBe(200);
    expect(hist3D.body.data.range).toBe('3D');
    expect(hist3D.body.data.observations.length).toBeLessThanOrEqual(4);
    expect(hist3D.body.data.observations.length).toBeGreaterThanOrEqual(3);

    // Selecting ALL returns all 10 observations and accurate stats
    const histAll = await request(app).get(`/api/flights/${targetFlight._id}/history?range=ALL`);
    expect(histAll.status).toBe(200);
    const stats = histAll.body.data.periodStats;
    const obsPrices = histAll.body.data.observations.map((o) => o.price);
    expect(stats.lowestPrice).toBe(Math.min(...obsPrices));
    expect(stats.highestPrice).toBe(Math.max(...obsPrices));
    expect(stats.initialPrice).toBe(obsPrices[0]);
    expect(stats.latestPrice).toBe(obsPrices[obsPrices.length - 1]);
    expect(stats.observationCount).toBe(10);

    const expectedPct = Number(
      (((stats.latestPrice - stats.initialPrice) / stats.initialPrice) * 100).toFixed(2)
    );
    expect(stats.percentageChange).toBe(expectedPct);

    // Route Analytics endpoint returns cheapest flight, date trends, and distribution
    const routeAnalytics = await request(app).get(`/api/routes/${routeId}/analytics`);
    expect(routeAnalytics.status).toBe(200);
    expect(routeAnalytics.body.data.totalPricedFlights).toBe(12);
    expect(routeAnalytics.body.data.cheapestFlight).toBeTruthy();
    expect(routeAnalytics.body.data.dateTrends).toHaveLength(3);
    expect(routeAnalytics.body.data.distribution.length).toBeGreaterThan(0);
  });
});
