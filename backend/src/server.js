const env = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const { getRedisStatus, getSharedRedis, closeSharedRedis } = require('./config/redis');
const { scheduleInitialRouteTracking, closeQueues, getQueueMetrics } = require('./queues');
const routeService = require('./services/routeService');
const { setHealthExtraProvider } = require('./controllers/healthController');
const { createApp } = require('./app');
const logger = require('./utils/logger');

let server = null;

async function startServer() {
  await connectDatabase();

  // Wire route creation -> initial BullMQ tracking pipeline
  routeService.setOnRouteCreatedHook(scheduleInitialRouteTracking);

  // Wire observability details into /api/health
  setHealthExtraProvider(async () => {
    const redisStatus = await getRedisStatus();
    let workerHeartbeat = null;
    if (redisStatus === 'connected') {
      try {
        const raw = await getSharedRedis().get('worker:heartbeat');
        workerHeartbeat = raw ? JSON.parse(raw) : null;
      } catch {
        workerHeartbeat = null;
      }
    }
    const queueMetrics = redisStatus === 'connected' ? await getQueueMetrics() : { available: false };
    return {
      redis: redisStatus,
      workerAlive: Boolean(workerHeartbeat),
      workerHeartbeat,
      queues: queueMetrics.queues || null,
    };
  });

  const app = createApp();

  server = app.listen(env.port, () => {
    logger.info('IndiGo Price Watch API server listening', {
      port: env.port,
      nodeEnv: env.nodeEnv,
      timezone: env.timezone,
    });
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, starting graceful shutdown`);
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await closeQueues();
    await closeSharedRedis();
    await disconnectDatabase();
    logger.info('API server shut down cleanly');
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

if (require.main === module) {
  startServer().catch((err) => {
    logger.error('Failed to start API server', { error: err.message });
    process.exit(1);
  });
}

module.exports = { startServer };
