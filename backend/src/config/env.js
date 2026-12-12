const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/indigo_price_watch',
  redisUrl: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  adminApiKey: process.env.ADMIN_API_KEY || 'dev-admin-key-change-in-production',
  timezone: process.env.TIMEZONE || 'Asia/Kolkata',
  collectionCron: process.env.COLLECTION_CRON || '0 6 * * *',
  discoveryCron: process.env.DISCOVERY_CRON || '30 5 * * *',
  workerConcurrency: parseInt(process.env.WORKER_CONCURRENCY || '3', 10),
  flightDataProvider: process.env.FLIGHT_DATA_PROVIDER || 'mock',
  discoveryHorizonDays: parseInt(process.env.DISCOVERY_HORIZON_DAYS || '60', 10),
  indigoPartnerApiUrl: process.env.INDIGO_PARTNER_API_URL || '',
  indigoPartnerApiKey: process.env.INDIGO_PARTNER_API_KEY || '',
  indigoPartnerClientId: process.env.INDIGO_PARTNER_CLIENT_ID || '',
};

module.exports = env;
