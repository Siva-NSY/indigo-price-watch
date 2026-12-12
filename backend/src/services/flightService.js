const routeRepository = require('../repositories/routeRepository');
const flightRepository = require('../repositories/flightRepository');
const { NotFoundError } = require('../utils/errors');

async function getFlightsForRoute(routeId, queryOptions) {
  const route = await routeRepository.findById(routeId);
  if (!route) {
    throw new NotFoundError('Tracked route not found');
  }
  const result = await flightRepository.listByRoute(routeId, queryOptions);
  return {
    route,
    ...result,
  };
}

async function getFlightDetails(flightId) {
  const flight = await flightRepository.findById(flightId);
  if (!flight) {
    throw new NotFoundError('Flight instance not found');
  }
  const route = await routeRepository.findById(flight.routeId);
  return {
    flight,
    route,
  };
}

module.exports = {
  getFlightsForRoute,
  getFlightDetails,
};
