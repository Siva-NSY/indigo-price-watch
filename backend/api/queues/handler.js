const { QueueClient } = require('@vercel/queue');
const { connectDatabase } = require('../../src/config/database');
const { enqueuePriceCollection, enqueueAnalyticsUpdate } = require('../../src/queues/vercel');
const { processRouteDiscoveryJob } = require('../../src/jobs/routeDiscoveryJob');
const { processPriceCollectionJob } = require('../../src/jobs/priceCollectionJob');
const { processAnalyticsUpdateJob } = require('../../src/jobs/analyticsUpdateJob');

const queue = new QueueClient();

module.exports = queue.handleNodeCallback(async (message, metadata) => {
  await connectDatabase();

  const job = { id: metadata.messageId, data: message };
  switch (message.jobType) {
    case 'ROUTE_DISCOVERY':
      return processRouteDiscoveryJob(job, {
        enqueueCollection: enqueuePriceCollection,
      });

    case 'PRICE_COLLECTION': {
      const result = await processPriceCollectionJob(job);
      if (message.routeId && !result?.skipped) {
        await enqueueAnalyticsUpdate(message.routeId, { reason: 'post-collection' });
      }
      return result;
    }

    case 'ANALYTICS_UPDATE':
      return processAnalyticsUpdateJob(job);

    default:
      throw new Error(`Unsupported queue job type: ${message.jobType}`);
  }
});

