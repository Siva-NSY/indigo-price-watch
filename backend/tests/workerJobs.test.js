const request = require('supertest');
const { createApp } = require('../src/app');
const { processRouteDiscoveryJob } = require('../src/jobs/routeDiscoveryJob');
const { processPriceCollectionJob } = require('../src/jobs/priceCollectionJob');
const { processAnalyticsUpdateJob } = require('../src/jobs/analyticsUpdateJob');
const MockFlightProvider = require('../src/providers/flightData/MockFlightProvider');
const TrackingJob = require('../src/models/TrackingJob');
const env = require('../src/config/env');

describe('Worker Jobs, Retries, Locks & Admin Endpoints (Phase 5)', () => {
  const app = createApp();

  test('Worker processors update TrackingJob records and handle failures + recovery', async () => {
    const routeRes = await request(app)
      .post('/api/routes')
      .send({ originCode: 'BLR', destinationCode: 'DEL' });
    const routeId = routeRes.body.data.route._id;

    // 1. Simulate a failing provider to test error tracking & retry metadata
    const failingProvider = {
      getAvailableTravelDates: async () => {
        throw new Error('Upstream partner API timeout');
      },
    };

    await expect(
      processPriceCollectionJob(
        { id: 'job-fail-1', data: { routeId, observationDate: '2026-12-12' } },
        { provider: failingProvider }
      )
    ).rejects.toThrow('Upstream partner API timeout');

    let jobDoc = await TrackingJob.findOne({ routeId, jobType: 'PRICE_COLLECTION' }).lean();
    expect(jobDoc.status).toBe('failed');
    expect(jobDoc.failureCount).toBe(1);
    expect(jobDoc.lastError).toBe('Upstream partner API timeout');

    // 2. Simulate BullMQ retry succeeding on next attempt
    const okProvider = new MockFlightProvider({ maxBookableDays: 2 });
    const okRes = await processPriceCollectionJob(
      { id: 'job-retry-2', data: { routeId, observationDate: '2026-12-12', maxDays: 2 } },
      { provider: okProvider }
    );
    expect(okRes.insertedCount).toBe(8);

    jobDoc = await TrackingJob.findOne({ routeId, jobType: 'PRICE_COLLECTION' }).lean();
    expect(jobDoc.status).toBe('completed');
    expect(jobDoc.failureCount).toBe(0);
    expect(jobDoc.lastError).toBeNull();

    // 3. Analytics update job runs cleanly
    const analRes = await processAnalyticsUpdateJob({
      id: 'job-anal-1',
      data: { routeId },
    });
    expect(analRes.updatedCount).toBe(8);
  });

  test('Distributed lock prevents concurrent duplicate job execution on the same route', async () => {
    const routeRes = await request(app)
      .post('/api/routes')
      .send({ originCode: 'MAA', destinationCode: 'CCU' });
    const routeId = routeRes.body.data.route._id;

    // Mock Redis client where SET NX returns null (lock already held)
    const heldLockRedis = {
      set: async () => null,
      eval: async () => 0,
    };

    const skipped = await processRouteDiscoveryJob(
      { id: 'job-locked', data: { routeId } },
      { redisClient: heldLockRedis }
    );
    expect(skipped).toEqual({ skipped: true, reason: 'lock-held' });
  });

  test('Admin endpoints require valid X-Admin-Key and support pause/resume', async () => {
    const routeRes = await request(app)
      .post('/api/routes')
      .send({ originCode: 'DEL', destinationCode: 'GOI' });
    const routeId = routeRes.body.data.route._id;

    const unauth = await request(app).get('/api/admin/jobs');
    expect(unauth.status).toBe(401);

    const pauseRes = await request(app)
      .post(`/api/admin/routes/${routeId}/pause`)
      .set('X-Admin-Key', env.adminApiKey);
    expect(pauseRes.status).toBe(200);
    expect(pauseRes.body.data.route.status).toBe('paused');

    const resumeRes = await request(app)
      .post(`/api/admin/routes/${routeId}/resume`)
      .set('X-Admin-Key', env.adminApiKey);
    expect(resumeRes.status).toBe(200);
    expect(resumeRes.body.data.route.status).toBe('active');
  });
});
