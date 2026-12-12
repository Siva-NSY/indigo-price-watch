const { getDatabaseStatus } = require('../config/database');
const env = require('../config/env');

let healthExtraProvider = null;

function setHealthExtraProvider(fn) {
  healthExtraProvider = fn;
}

async function getHealth(_req, res) {
  const dbStatus = getDatabaseStatus();
  const extra = typeof healthExtraProvider === 'function' ? await healthExtraProvider() : {};

  const providerMode =
    env.flightDataProvider === 'indigo' && env.indigoPartnerApiKey
      ? 'INDIGO_PARTNER_API'
      : 'MOCK_PROVIDER';

  res.json({
    success: true,
    data: {
      status: dbStatus === 'connected' ? 'healthy' : 'degraded',
      service: 'indigo-price-watch-api',
      timestamp: new Date().toISOString(),
      timezone: env.timezone,
      database: dbStatus,
      providerMode,
      ...extra,
    },
  });
}

module.exports = {
  getHealth,
  setHealthExtraProvider,
};
