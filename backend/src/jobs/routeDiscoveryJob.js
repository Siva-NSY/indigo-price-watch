const TrackingJob = require('../models/TrackingJob');
const routeRepository = require('../repositories/routeRepository');
const { discoverRouteFlights } = require('../services/discoveryService');
const { acquireDistributedLock, releaseDistributedLock } = require('../config/redis');
const logger = require('../utils/logger');

async function processRouteDiscoveryJob(job, { redisClient = null, enqueueCollection = null } = {}) {
  const startMs = Date.now();
  const { routeId, sweepAll = false, force = false } = job.data || {};
  const lockKey = `lock:route-discovery:${routeId || 'sweep'}`;
  const lockToken = await acquireDistributedLock(redisClient, lockKey, 180000);

  if (!lockToken) {
    logger.warn('Skipped route discovery job because distributed lock is held', {
      jobId: job.id,
      lockKey,
    });
    return { skipped: true, reason: 'lock-held' };
  }

  try {
    if (sweepAll || !routeId) {
      const activeRoutes = await routeRepository.listActiveRoutes();
      const results = [];
      for (const route of activeRoutes) {
        const res = await discoverRouteFlights(route._id, { force });
        results.push({ routeId: String(route._id), discoveredFlights: res.discoveredFlights });
        if (typeof enqueueCollection === 'function') {
          await enqueueCollection(route._id, { reason: 'discovery-sweep' });
        }
      }
      return { sweepAll: true, routesProcessed: results.length, results };
    }

    await TrackingJob.findOneAndUpdate(
      { routeId, jobType: 'ROUTE_DISCOVERY' },
      {
        $setOnInsert: { routeId, jobType: 'ROUTE_DISCOVERY' },
        $set: { status: 'running', lastRunAt: new Date(), queueMessageId: String(job.id) },
      },
      { upsert: true }
    );

    const result = await discoverRouteFlights(routeId, { force });
    const durationMs = Date.now() - startMs;

    await TrackingJob.findOneAndUpdate(
      { routeId, jobType: 'ROUTE_DISCOVERY' },
      {
        $set: {
          status: 'completed',
          lastSuccessfulRun: new Date(),
          failureCount: 0,
          lastError: null,
          lastDurationMs: durationMs,
          metadata: {
            discoveredDates: result.discoveredDates,
            discoveredFlights: result.discoveredFlights,
          },
        },
      }
    );

    if (typeof enqueueCollection === 'function' && !result.skipped) {
      await enqueueCollection(routeId, { reason: 'post-discovery' });
    }

    return result;
  } catch (err) {
    if (routeId) {
      await TrackingJob.findOneAndUpdate(
        { routeId, jobType: 'ROUTE_DISCOVERY' },
        {
          $setOnInsert: { routeId, jobType: 'ROUTE_DISCOVERY' },
          $set: {
            status: 'failed',
            lastError: err.message,
            lastDurationMs: Date.now() - startMs,
          },
          $inc: { failureCount: 1 },
        },
        { upsert: true }
      );
    }
    throw err;
  } finally {
    await releaseDistributedLock(redisClient, lockKey, lockToken);
  }
}

module.exports = { processRouteDiscoveryJob };

