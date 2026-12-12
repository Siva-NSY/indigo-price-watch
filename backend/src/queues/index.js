const { Queue } = require('bullmq');
const { createRedisConnection } = require('../config/redis');
const TrackingJob = require('../models/TrackingJob');
const { getISTDateString } = require('../utils/time');
const logger = require('../utils/logger');

const QUEUE_NAMES = {
  ROUTE_DISCOVERY: 'route-discovery',
  PRICE_COLLECTION: 'price-collection',
  ANALYTICS_UPDATE: 'analytics-update',
};

const DEFAULT_JOB_OPTIONS = {
  attempts: 5,
  backoff: {
    type: 'exponential',
    delay: 5000,
  },
  removeOnComplete: { count: 300 },
  removeOnFail: { count: 500 },
};

let queueConnection = null;
let queues = null;

function getQueues() {
  if (!queues) {
    queueConnection = createRedisConnection({ lazyConnect: true });
    queues = {
      routeDiscovery: new Queue(QUEUE_NAMES.ROUTE_DISCOVERY, {
        connection: queueConnection,
        defaultJobOptions: DEFAULT_JOB_OPTIONS,
      }),
      priceCollection: new Queue(QUEUE_NAMES.PRICE_COLLECTION, {
        connection: queueConnection,
        defaultJobOptions: DEFAULT_JOB_OPTIONS,
      }),
      analyticsUpdate: new Queue(QUEUE_NAMES.ANALYTICS_UPDATE, {
        connection: queueConnection,
        defaultJobOptions: DEFAULT_JOB_OPTIONS,
      }),
    };
    Object.values(queues).forEach((q) => {
      q.on('error', (err) => {
        logger.warn('BullMQ queue error', { queue: q.name, error: err.message });
      });
    });
  }
  return queues;
}

async function closeQueues() {
  if (queues) {
    await Promise.all([
      queues.routeDiscovery.close(),
      queues.priceCollection.close(),
      queues.analyticsUpdate.close(),
    ]);
    queues = null;
  }
  if (queueConnection) {
    try {
      await queueConnection.quit();
    } catch {
      queueConnection.disconnect();
    }
    queueConnection = null;
  }
}

async function enqueueRouteDiscovery(routeId, { reason = 'scheduled', force = false } = {}) {
  const istDate = getISTDateString();
  const jobId = force
    ? `discover-${routeId}-${Date.now()}`
    : `discover-${routeId}-${istDate}`;

  await TrackingJob.findOneAndUpdate(
    { routeId, jobType: 'ROUTE_DISCOVERY' },
    {
      $setOnInsert: { routeId, jobType: 'ROUTE_DISCOVERY' },
      $set: { status: 'scheduled', queueMessageId: jobId, nextRunAt: new Date() },
    },
    { upsert: true }
  );

  const q = getQueues();
  return q.routeDiscovery.add(
    'discover-route',
    { routeId: String(routeId), reason, force, istDate },
    { ...DEFAULT_JOB_OPTIONS, jobId }
  );
}

async function enqueuePriceCollection(routeId, { reason = 'scheduled', force = false } = {}) {
  const istDate = getISTDateString();
  const jobId = force
    ? `collect-${routeId}-${Date.now()}`
    : `collect-${routeId}-${istDate}`;

  await TrackingJob.findOneAndUpdate(
    { routeId, jobType: 'PRICE_COLLECTION' },
    {
      $setOnInsert: { routeId, jobType: 'PRICE_COLLECTION' },
      $set: { status: 'scheduled', queueMessageId: jobId, nextRunAt: new Date() },
    },
    { upsert: true }
  );

  const q = getQueues();
  return q.priceCollection.add(
    'collect-route-prices',
    { routeId: String(routeId), reason, force, observationDate: istDate },
    { ...DEFAULT_JOB_OPTIONS, jobId }
  );
}

async function enqueueAnalyticsUpdate(routeId, { reason = 'post-collection' } = {}) {
  const istDate = getISTDateString();
  const jobId = `analytics-${routeId}-${istDate}-${Date.now()}`;

  await TrackingJob.findOneAndUpdate(
    { routeId, jobType: 'ANALYTICS_UPDATE' },
    {
      $setOnInsert: { routeId, jobType: 'ANALYTICS_UPDATE' },
      $set: { status: 'scheduled', queueMessageId: jobId, nextRunAt: new Date() },
    },
    { upsert: true }
  );

  const q = getQueues();
  return q.analyticsUpdate.add(
    'update-route-analytics',
    { routeId: String(routeId), reason },
    { ...DEFAULT_JOB_OPTIONS, jobId }
  );
}

/**
 * Safely schedules initial discovery + price collection when a new route is created.
 * Persists TrackingJob records in MongoDB first so state is never lost if Redis is restarting.
 */
async function scheduleInitialRouteTracking(route) {
  try {
    await enqueuePriceCollection(route._id, { reason: 'route-created', force: false });
  } catch (err) {
    logger.warn('Could not enqueue initial BullMQ job immediately (TrackingJob persisted in MongoDB)', {
      routeId: String(route._id),
      error: err.message,
    });
  }
}

async function getQueueMetrics() {
  try {
    const q = getQueues();
    const [discCounts, collCounts, analCounts] = await Promise.all([
      q.routeDiscovery.getJobCounts('waiting', 'active', 'delayed', 'failed', 'completed'),
      q.priceCollection.getJobCounts('waiting', 'active', 'delayed', 'failed', 'completed'),
      q.analyticsUpdate.getJobCounts('waiting', 'active', 'delayed', 'failed', 'completed'),
    ]);
    return {
      available: true,
      queues: {
        routeDiscovery: discCounts,
        priceCollection: collCounts,
        analyticsUpdate: analCounts,
      },
    };
  } catch (err) {
    return { available: false, error: err.message };
  }
}

module.exports = {
  QUEUE_NAMES,
  DEFAULT_JOB_OPTIONS,
  getQueues,
  closeQueues,
  enqueueRouteDiscovery,
  enqueuePriceCollection,
  enqueueAnalyticsUpdate,
  scheduleInitialRouteTracking,
  getQueueMetrics,
};

