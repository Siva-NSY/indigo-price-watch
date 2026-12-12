const env = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const { closeQueues } = require('../queues');
const { closeSharedRedis } = require('../config/redis');
const { startWorkers } = require('./workers/workerRunner');
const { registerDailySchedules } = require('./schedulers/cronScheduler');
const logger = require('./utils/logger');

async function bootWorkerService() {
  logger.info('Booting independent IndiGo Price Watch worker service', {
    timezone: env.timezone,
    concurrency: env.workerConcurrency,
    provider: env.flightDataProvider,
  });

  await connectDatabase();
  const workers = startWorkers();
  await registerDailySchedules();

  const shutdown = async (signal) => {
    logger.info(`Worker received ${signal}, draining active jobs before shutdown`);
    await workers.close();
    await closeQueues();
    await closeSharedRedis();
    await disconnectDatabase();
    logger.info('Worker service shut down cleanly');
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

if (require.main === module) {
  bootWorkerService().catch((err) => {
    logger.error('Worker service failed to start', { error: err.message, stack: err.stack });
    process.exit(1);
  });
}

module.exports = { bootWorkerService };
