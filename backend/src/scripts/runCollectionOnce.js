const { connectDatabase, disconnectDatabase } = require('../config/database');
const routeRepository = require('../repositories/routeRepository');
const { collectRoutePrices } = require('../services/priceCollectionService');
const logger = require('../utils/logger');

async function run() {
  await connectDatabase();
  const routes = await routeRepository.listActiveRoutes();
  logger.info('Running local one-shot collection sweep', { activeRoutes: routes.length });

  for (const route of routes) {
    const result = await collectRoutePrices(route._id, { jobId: `cli-sweep-${Date.now()}` });
    logger.info('Collected route', result);
  }

  await disconnectDatabase();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
