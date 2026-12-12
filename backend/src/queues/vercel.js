const { send, sendBatch } = require('@vercel/queue');
const TrackingJob = require('../models/TrackingJob');
const routeRepository = require('../repositories/routeRepository');
const { getISTDateString } = require('../utils/time');
const logger = require('../utils/logger');

const QUEUE_TOPIC = 'indigo-price-watch-jobs';
const QUEUE_RETENTION_SECONDS = 24 * 60 * 60;

function makeJobId(jobType, routeId, { force = false } = {}) {
  const prefix = jobType.toLowerCase().replaceAll('_', '-');
  if (force) return `${prefix}-${routeId}-${Date.now()}`;
  return `${prefix}-${routeId}-${getISTDateString()}`;
}

async function persistScheduledJob(jobType, routeId, jobId, messageId = null) {
  if (!routeId) return;
  await TrackingJob.findOneAndUpdate(
    { routeId, jobType },
    {
      $setOnInsert: { routeId, jobType },
      $set: {
        status: 'scheduled',
        queueMessageId: messageId || jobId,
        nextRunAt: new Date(),
      },
    },
    { upsert: true }
  );
}

async function enqueueJob(jobType, routeId, options = {}) {
  const normalizedRouteId = routeId ? String(routeId) : null;
  const jobId = makeJobId(jobType, normalizedRouteId || 'all', options);
  const payload = {
    jobType,
    routeId: normalizedRouteId,
    reason: options.reason || 'scheduled',
    force: Boolean(options.force),
    observationDate: getISTDateString(),
  };

  await persistScheduledJob(jobType, normalizedRouteId, jobId);
  const result = await send(QUEUE_TOPIC, payload, {
    idempotencyKey: jobId,
    retentionSeconds: QUEUE_RETENTION_SECONDS,
  });
  await persistScheduledJob(jobType, normalizedRouteId, jobId, result.messageId);
  return { id: result.messageId || jobId, messageId: result.messageId || null };
}

async function enqueueRouteDiscovery(routeId, options = {}) {
  return enqueueJob('ROUTE_DISCOVERY', routeId, options);
}

async function enqueuePriceCollection(routeId, options = {}) {
  return enqueueJob('PRICE_COLLECTION', routeId, options);
}

async function enqueueAnalyticsUpdate(routeId, options = {}) {
  return enqueueJob('ANALYTICS_UPDATE', routeId, options);
}

async function enqueueDailyJobs(jobType) {
  const routes = await routeRepository.listActiveRoutes();
  const prefix = jobType.toLowerCase().replaceAll('_', '-');
  const date = getISTDateString();
  let queued = 0;

  for (let i = 0; i < routes.length; i += 100) {
    const batchRoutes = routes.slice(i, i + 100);
    const messages = batchRoutes.map((route) => {
      const routeId = String(route._id);
      return {
        payload: {
          jobType,
          routeId,
          reason: 'daily-cron',
          force: false,
          observationDate: date,
        },
        idempotencyKey: `${prefix}-${routeId}-${date}`,
        retentionSeconds: QUEUE_RETENTION_SECONDS,
      };
    });

    const results = await sendBatch(QUEUE_TOPIC, messages);
    const failures = results.filter((result) => result.status === 'failed');
    if (failures.length) {
      throw new Error(`Could not enqueue ${failures.length} ${jobType} jobs`);
    }

    const writes = batchRoutes.map((route, index) => ({
      updateOne: {
        filter: { routeId: route._id, jobType },
        update: {
          $setOnInsert: { routeId: route._id, jobType },
          $set: {
            status: 'scheduled',
            queueMessageId: results[index].messageId || `${prefix}-${route._id}-${date}`,
            nextRunAt: new Date(),
          },
        },
        upsert: true,
      },
    }));
    if (writes.length) await TrackingJob.bulkWrite(writes, { ordered: false });
    queued += results.length;
  }

  return { queued, routes: routes.length };
}

async function scheduleInitialRouteTracking(route) {
  try {
    await enqueuePriceCollection(route._id, { reason: 'route-created' });
  } catch (err) {
    logger.warn('Could not enqueue initial price collection through Vercel Queues', {
      routeId: String(route._id),
      error: err.message,
    });
  }
}

async function getQueueMetrics() {
  return {
    available: true,
    provider: 'Vercel Queues',
    queues: null,
  };
}

module.exports = {
  QUEUE_TOPIC,
  enqueueRouteDiscovery,
  enqueuePriceCollection,
  enqueueAnalyticsUpdate,
  enqueueDailyJobs,
  scheduleInitialRouteTracking,
  getQueueMetrics,
};

