const Route = require('../models/Route');
const FlightInstance = require('../models/FlightInstance');
const PriceObservation = require('../models/PriceObservation');

async function findByCodes(originCode, destinationCode) {
  return Route.findOne({
    originCode: originCode.toUpperCase(),
    destinationCode: destinationCode.toUpperCase(),
  }).lean();
}

async function findById(id) {
  return Route.findById(id).lean();
}

async function createRouteDoc(data) {
  const doc = await Route.create(data);
  return doc.toObject();
}

async function listPaginated({ page = 1, limit = 24 }) {
  const skip = (page - 1) * limit;
  const [routes, totalRoutes, activeRoutes, totalFlightInstances, totalObservations] =
    await Promise.all([
      Route.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Route.countDocuments(),
      Route.countDocuments({ status: 'active' }),
      FlightInstance.countDocuments(),
      PriceObservation.countDocuments(),
    ]);

  return {
    routes,
    pagination: {
      page,
      limit,
      total: totalRoutes,
      totalPages: Math.ceil(totalRoutes / limit) || 1,
    },
    summary: {
      totalRoutes,
      activeRoutes,
      totalFlightInstances,
      totalObservations,
    },
  };
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function searchRoutes(query) {
  const cleaned = String(query || '').trim().toLowerCase();
  if (!cleaned) {
    return Route.find().sort({ createdAt: -1 }).limit(30).lean();
  }

  // Support "Hyderabad to Patna", "HYD -> PAT", "HYD PAT", or single city/code
  const pairMatch = cleaned.split(/\s+(?:to|->|→|-)\s+/i).filter(Boolean);
  if (pairMatch.length === 2) {
    const [origTerm, destTerm] = pairMatch;
    const origRegex = new RegExp(escapeRegex(origTerm), 'i');
    const destRegex = new RegExp(escapeRegex(destTerm), 'i');

    return Route.find({
      $and: [
        {
          $or: [
            { originCode: origRegex },
            { 'origin.city': origRegex },
            { 'origin.name': origRegex },
          ],
        },
        {
          $or: [
            { destinationCode: destRegex },
            { 'destination.city': destRegex },
            { 'destination.name': destRegex },
          ],
        },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
  }

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const regexFilters = tokens.map((token) => ({
    searchText: new RegExp(escapeRegex(token), 'i'),
  }));

  return Route.find({ $and: regexFilters }).sort({ createdAt: -1 }).limit(30).lean();
}

async function updateRouteMetrics(routeId, update) {
  return Route.findByIdAndUpdate(routeId, { $set: update }, { new: true }).lean();
}

async function updateStatus(routeId, status) {
  return Route.findByIdAndUpdate(routeId, { $set: { status } }, { new: true }).lean();
}

async function listActiveRoutes() {
  return Route.find({ status: 'active' }).lean();
}

module.exports = {
  findByCodes,
  findById,
  createRouteDoc,
  listPaginated,
  searchRoutes,
  updateRouteMetrics,
  updateStatus,
  listActiveRoutes,
};
