const FlightDataProvider = require('./FlightDataProvider');
const { AppError } = require('../../utils/errors');

/**
 * Authorized IndiGo (6E) Partner / IATA NDC API Adapter.
 *
 * Integration Notes:
 * - IndiGo operates on Navitaire and distributes official inventory and fares
 *   via authorized channels (Amadeus Travel Platform NDC 21.3, Travelport Universal API,
 *   or IndiGo Direct Partner / Agent Portal with IATA/TIDS accreditation).
 * - This adapter intentionally refuses to scrape consumer web pages or bypass
 *   CAPTCHA / anti-bot controls.
 */
class IndigoProvider extends FlightDataProvider {
  constructor({ apiUrl, apiKey, clientId } = {}) {
    super();
    this.apiUrl = apiUrl;
    this.apiKey = apiKey;
    this.clientId = clientId;
  }

  getProviderName() {
    return 'IndigoAuthorizedPartnerProvider';
  }

  getSourceType() {
    return 'INDIGO_PARTNER_API';
  }

  isConfigured() {
    return Boolean(this.apiUrl && this.apiKey);
  }

  _assertConfigured() {
    if (!this.isConfigured()) {
      throw new AppError(
        'IndiGo authorized partner/NDC API credentials are not configured. Set INDIGO_PARTNER_API_URL and INDIGO_PARTNER_API_KEY or use FLIGHT_DATA_PROVIDER=mock for development.',
        503,
        'PROVIDER_NOT_CONFIGURED'
      );
    }
  }

  async getAvailableTravelDates(_origin, _destination, _options = {}) {
    this._assertConfigured();
    throw new AppError(
      'Authorized partner schedule endpoint integration must be bound to your NDC/Partner contract schema.',
      501,
      'PARTNER_ADAPTER_STUB'
    );
  }

  async searchFlights(_origin, _destination, _travelDate) {
    this._assertConfigured();
    throw new AppError(
      'Authorized partner air-shopping endpoint must be bound to your NDC/Partner contract schema.',
      501,
      'PARTNER_ADAPTER_STUB'
    );
  }

  async getFlightDetails(_flightIdentifier) {
    this._assertConfigured();
    throw new AppError('Authorized partner offer-price lookup not yet bound.', 501, 'PARTNER_ADAPTER_STUB');
  }

  async getFlightPrices(_flightIdentifier) {
    this._assertConfigured();
    throw new AppError('Authorized partner fare quote lookup not yet bound.', 501, 'PARTNER_ADAPTER_STUB');
  }
}

module.exports = IndigoProvider;
