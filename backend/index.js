const { createApp } = require('./src/app');
const { connectDatabase } = require('./src/config/database');
const routeService = require('./src/services/routeService');
const queueProvider = require('./src/queues/provider');
const vercelQueues = require('./src/queues/vercel');

queueProvider.setQueueProvider(vercelQueues);
routeService.setOnRouteCreatedHook(vercelQueues.scheduleInitialRouteTracking);

const connectMongoBeforeRoutes = async (_req, _res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = createApp({ beforeRoutes: [connectMongoBeforeRoutes] });

