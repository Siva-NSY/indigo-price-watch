const env = require('../../config/env');
const MockFlightProvider = require('./MockFlightProvider');
const IndigoProvider = require('./IndigoProvider');

let overrideProvider = null;

function setFlightDataProvider(provider) {
  overrideProvider = provider;
}

function getFlightDataProvider() {
  if (overrideProvider) {
    return overrideProvider;
  }

  if (env.flightDataProvider === 'indigo') {
    const indigo = new IndigoProvider({
      apiUrl: env.indigoPartnerApiUrl,
      apiKey: env.indigoPartnerApiKey,
      clientId: env.indigoPartnerClientId,
    });
    if (indigo.isConfigured()) {
      return indigo;
    }
  }

  return new MockFlightProvider({
    maxBookableDays: Math.max(env.discoveryHorizonDays, 90),
  });
}

module.exports = {
  getFlightDataProvider,
  setFlightDataProvider,
  MockFlightProvider,
  IndigoProvider,
};
