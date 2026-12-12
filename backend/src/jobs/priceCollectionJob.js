const TrackingJob = require('../models/TrackingJob');
const routeRepository = require('../repositories/routeRepository');
const { collectRoutePrices } = require('../services/priceCollectionService');
const { acquireDistributedLock, releaseDistributedLock } = require('../config/redis');
const logger = require('../utils/logger');

async function processPriceCollectionJob(job, { redisClient = null, provider = null } = {}) {
  const startMs = Date.now();
  const { routeId, sweepAll = false, force = false, observationDate } = job.data || {};
  const lockKey = `lock:price-collection:${routeId || 'sweep'}`;
  const lockToken = await acquireDistributedLock(redisClient, lockKey, 240000);

  if (!lockToken) {
    logger.warn('Skipped price collection job because distributed lock is held', {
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
        const res = await collectRoutePrices(route._id, {
          jobId: String(job.id),
          observationDate,
          force,
          provider,
        });
        results.push(res);
      }
      return { sweepAll: true, routesProcessed: results.length, results };
    }

    await TrackingJob.findOneAndUpdate(
      { routeId, jobType: 'PRICE_COLLECTION' },
      {
        $setOnInsert: { routeId, jobType: 'PRICE_COLLECTION' },
        $set: { status: 'running', lastRunAt: new Date(), queueMessageId: String(job.id) },
      },
      { upsert: true }
    );

    const result = await collectRoutePrices(routeId, {
      jobId: String(job.id),
      observationDate,
      force,
      provider,
    });
    const durationMs = Date.now() - startMs;

    await TrackingJob.findOneAndUpdate(
      { routeId, jobType: 'PRICE_COLLECTION' },
      {
        $set: {
          status: 'completed',
          lastSuccessfulRun: new Date(),
          failureCount: 0,
          lastError: null,
          lastDurationMs: durationMs,
          metadata: {
            insertedCount: result.insertedCount,
            duplicateCount: result.duplicateCount,
            observationDate: result.observationDate,
          },
        },
      }
    );

    return result;
  } catch (err) {
    if (routeId) {
      await TrackingJob.findOneAndUpdate(
        { routeId, jobType: 'PRICE_COLLECTION' },
        {
          $setOnInsert: { routeId, jobType: 'PRICE_COLLECTION' },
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

module.exports = { processPriceCollectionJob };

