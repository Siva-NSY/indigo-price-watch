const { Worker } = require('bullmq');
const env = require('../config/env');
const { createRedisConnection } = require('../config/redis');
const {
  QUEUE_NAMES,
  enqueuePriceCollection,
  enqueueAnalyticsUpdate,
} = require('../queues');
const { processRouteDiscoveryJob } = require('../jobs/routeDiscoveryJob');
const { processPriceCollectionJob } = require('../jobs/priceCollectionJob');
const { processAnalyticsUpdateJob } = require('../jobs/analyticsUpdateJob');
const logger = require('../utils/logger');

function startWorkers() {
  const lockRedis = createRedisConnection({ lazyConnect: false });

  const attachCommonListeners = (worker, name) => {
    worker.on('completed', (job) => {
      logger.info(`Worker [${name}] completed job`, { jobId: job.id });
    });

    worker.on('failed', (job, err) => {
      logger.error(`Worker [${name}] job failed`, {
        jobId: job?.id,
        attemptsMade: job?.attemptsMade,
        error: err?.message,
      });
    });

    worker.on('error', (err) => {
      logger.error(`Worker [${name}] encountered connection/runtime error`, {
        error: err.message,
      });
    });
  };

  const discoveryWorker = new Worker(
    QUEUE_NAMES.ROUTE_DISCOVERY,
    async (job) =>
      processRouteDiscoveryJob(job, {
        redisClient: lockRedis,
        enqueueCollection: enqueuePriceCollection,
      }),
    {
      connection: createRedisConnection({ lazyConnect: false }),
      concurrency: env.workerConcurrency,
    }
  );

  const collectionWorker = new Worker(
    QUEUE_NAMES.PRICE_COLLECTION,
    async (job) => {
      const result = await processPriceCollectionJob(job, { redisClient: lockRedis });
      if (job.data?.routeId && !result?.skipped) {
        await enqueueAnalyticsUpdate(job.data.routeId, { reason: 'post-collection' }).catch(() => {});
      }
      return result;
    },
    {
      connection: createRedisConnection({ lazyConnect: false }),
      concurrency: env.workerConcurrency,
    }
  );

  const analyticsWorker = new Worker(
    QUEUE_NAMES.ANALYTICS_UPDATE,
    async (job) => processAnalyticsUpdateJob(job, { redisClient: lockRedis }),
    {
      connection: createRedisConnection({ lazyConnect: false }),
      concurrency: env.workerConcurrency,
    }
  );

  attachCommonListeners(discoveryWorker, 'route-discovery');
  attachCommonListeners(collectionWorker, 'price-collection');
  attachCommonListeners(analyticsWorker, 'analytics-update');

  // Heartbeat key for worker health observability
  const heartbeatTimer = setInterval(() => {
    lockRedis
      .set(
        'worker:heartbeat',
        JSON.stringify({
          pid: process.pid,
          updatedAt: new Date().toISOString(),
          concurrency: env.workerConcurrency,
        }),
        'EX',
        45
      )
      .catch(() => {});
  }, 15000);

  return {
    discoveryWorker,
    collectionWorker,
    analyticsWorker,
    async close() {
      clearInterval(heartbeatTimer);
      await Promise.all([
        discoveryWorker.close(),
        collectionWorker.close(),
        analyticsWorker.close(),
      ]);
      try {
        await lockRedis.quit();
      } catch {
        lockRedis.disconnect();
      }
    },
  };
}

module.exports = { startWorkers };
