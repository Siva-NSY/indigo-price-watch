const { createApp } = require('./appFactory');

function connectAndConfigureVercel() {
  if (!process.env.VERCEL) return createApp();

  const { connectDatabase } = require('./config/database');
  const routeService = require('./services/routeService');
  const queueProvider = require('./queues/provider');
  const vercelQueues = require('./queues/vercel');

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

  return createApp({ beforeRoutes: [connectMongoBeforeRoutes] });
}

const app = connectAndConfigureVercel();
app.createApp = createApp;

module.exports = app;

