const env = require('../config/env');
const routeRepository = require('../repositories/routeRepository');
const {
  getQueues,
  DEFAULT_JOB_OPTIONS,
  enqueuePriceCollection,
} = require('../queues');
const { getISTDateString } = require('../utils/time');
const logger = require('../utils/logger');

/**
 * Registers persistent repeatable BullMQ schedules using IST (Asia/Kolkata)
 * and reconciles any active MongoDB routes missing today's observation.
 */
async function registerDailySchedules() {
  const q = getQueues();

  await q.routeDiscovery.upsertJobScheduler(
    'daily-route-discovery-sweep',
    {
      pattern: env.discoveryCron,
      tz: env.timezone,
    },
    {
      name: 'discover-all-active-routes',
      data: { sweepAll: true, reason: 'daily-cron' },
      opts: DEFAULT_JOB_OPTIONS,
    }
  );

  await q.priceCollection.upsertJobScheduler(
    'daily-price-collection-sweep',
    {
      pattern: env.collectionCron,
      tz: env.timezone,
    },
    {
      name: 'collect-all-active-routes',
      data: { sweepAll: true, reason: 'daily-cron' },
      opts: DEFAULT_JOB_OPTIONS,
    }
  );

  logger.info('Registered BullMQ IST repeatable schedules', {
    timezone: env.timezone,
    discoveryCron: env.discoveryCron,
    collectionCron: env.collectionCron,
  });

  // Reconcile active routes stored in MongoDB that haven't collected today (IST)
  const todayIST = getISTDateString();
  const activeRoutes = await routeRepository.listActiveRoutes();
  let reconciled = 0;

  for (const route of activeRoutes) {
    const lastSuccessIST = route.lastSuccessfulCollectionAt
      ? getISTDateString(new Date(route.lastSuccessfulCollectionAt))
      : null;

    if (lastSuccessIST !== todayIST) {
      await enqueuePriceCollection(route._id, { reason: 'startup-reconciliation' });
      reconciled += 1;
    }
  }

  if (reconciled > 0) {
    logger.info('Reconciled pending active routes on worker startup', {
      reconciled,
      todayIST,
    });
  }
}

module.exports = {
  registerDailySchedules,
};
