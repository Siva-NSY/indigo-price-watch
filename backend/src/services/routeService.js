const routeRepository = require('../repositories/routeRepository');
const { getAirportByCode } = require('../utils/airports');
const { ValidationError, NotFoundError } = require('../utils/errors');
const env = require('../config/env');

let onRouteCreatedHook = null;

function setOnRouteCreatedHook(fn) {
  onRouteCreatedHook = fn;
}

async function createOrGetRoute({ originCode, destinationCode }) {
  const origUpper = originCode.trim().toUpperCase();
  const destUpper = destinationCode.trim().toUpperCase();

  if (origUpper === destUpper) {
    throw new ValidationError('Origin and destination airports must be different');
  }

  const origin = getAirportByCode(origUpper);
  if (!origin) {
    throw new ValidationError(`Unsupported or invalid origin airport code: ${origUpper}`);
  }

  const destination = getAirportByCode(destUpper);
  if (!destination) {
    throw new ValidationError(`Unsupported or invalid destination airport code: ${destUpper}`);
  }

  const existing = await routeRepository.findByCodes(origUpper, destUpper);
  if (existing) {
    return { route: existing, alreadyExists: true };
  }

  const searchText = [
    origin.code,
    origin.city,
    origin.name,
    destination.code,
    destination.city,
    destination.name,
    `${origin.city} to ${destination.city}`,
    `${origin.code} to ${destination.code}`,
  ]
    .join(' ')
    .toLowerCase();

  try {
    const created = await routeRepository.createRouteDoc({
      originCode: origin.code,
      destinationCode: destination.code,
      origin,
      destination,
      searchText,
      status: 'active',
      discoveryHorizonDays: env.discoveryHorizonDays,
      trackingStartedAt: new Date(),
    });

    if (typeof onRouteCreatedHook === 'function') {
      await onRouteCreatedHook(created);
    }

    return { route: created, alreadyExists: false };
  } catch (err) {
    // Safe concurrency handling: if another request won the race, return the winner's route
    if (err && err.code === 11000) {
      const concurrentExisting = await routeRepository.findByCodes(origUpper, destUpper);
      if (concurrentExisting) {
        return { route: concurrentExisting, alreadyExists: true };
      }
    }
    throw err;
  }
}

async function getRoutes({ page, limit }) {
  return routeRepository.listPaginated({ page, limit });
}

async function searchRoutes(query) {
  const routes = await routeRepository.searchRoutes(query);
  return { routes };
}

async function getRouteById(id) {
  const route = await routeRepository.findById(id);
  if (!route) {
    throw new NotFoundError('Tracked route not found');
  }
  return route;
}

module.exports = {
  setOnRouteCreatedHook,
  createOrGetRoute,
  getRoutes,
  searchRoutes,
  getRouteById,
};
