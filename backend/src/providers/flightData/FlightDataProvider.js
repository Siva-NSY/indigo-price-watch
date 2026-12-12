/**
 * Abstract base contract for flight data providers.
 * All airline-specific or partner-specific integrations must implement this interface.
 */
class FlightDataProvider {
  getProviderName() {
    throw new Error('getProviderName() must be implemented');
  }

  getSourceType() {
    throw new Error('getSourceType() must be implemented');
  }

  /**
   * Returns upcoming bookable travel dates (YYYY-MM-DD in IST) supported by the provider.
   * @param {string} _origin
   * @param {string} _destination
   * @param {{ maxDays?: number, fromDate?: string }} _options
   * @returns {Promise<string[]>}
   */
  async getAvailableTravelDates(_origin, _destination, _options = {}) {
    throw new Error('getAvailableTravelDates() must be implemented');
  }

  /**
   * Searches available flights and current fares for a given route and travelDate.
   * @param {string} _origin
   * @param {string} _destination
   * @param {string} _travelDate
   * @returns {Promise<Array<Object>>}
   */
  async searchFlights(_origin, _destination, _travelDate) {
    throw new Error('searchFlights() must be implemented');
  }

  /**
   * Fetches detailed metadata for a specific flight identifier.
   * @param {Object} _flightIdentifier
   */
  async getFlightDetails(_flightIdentifier) {
    throw new Error('getFlightDetails() must be implemented');
  }

  /**
   * Fetches current fare quote for a specific flight identifier.
   * @param {Object} _flightIdentifier
   */
  async getFlightPrices(_flightIdentifier) {
    throw new Error('getFlightPrices() must be implemented');
  }
}

module.exports = FlightDataProvider;
