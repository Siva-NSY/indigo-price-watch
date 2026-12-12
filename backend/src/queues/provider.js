const vercelQueues = require('./vercel');

let activeProvider = process.env.VERCEL ? vercelQueues : null;

function getActiveProvider() {
  if (!activeProvider) activeProvider = require('./index');
  return activeProvider;
}

function setQueueProvider(provider) {
  activeProvider = provider;
}

module.exports = {
  setQueueProvider,
  getQueueMetrics: (...args) => getActiveProvider().getQueueMetrics(...args),
  enqueueRouteDiscovery: (...args) => getActiveProvider().enqueueRouteDiscovery(...args),
  enqueuePriceCollection: (...args) => getActiveProvider().enqueuePriceCollection(...args),
  enqueueAnalyticsUpdate: (...args) => getActiveProvider().enqueueAnalyticsUpdate(...args),
  scheduleInitialRouteTracking: (...args) =>
    getActiveProvider().scheduleInitialRouteTracking(...args),
};

