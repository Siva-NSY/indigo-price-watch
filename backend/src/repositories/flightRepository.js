const FlightInstance = require('../models/FlightInstance');
const { getISTDateString } = require('../utils/time');

async function upsertFlightInstance(routeId, flightData) {
  const instanceKey = FlightInstance.buildInstanceKey({
    routeId,
    travelDate: flightData.travelDate,
    flightNumber: flightData.flightNumber,
    originCode: flightData.originCode,
    destinationCode: flightData.destinationCode,
    departureTime: flightData.departureTime,
    arrivalTime: flightData.arrivalTime,
    stops: flightData.stops,
    segments: flightData.segments,
  });

  const now = new Date();

  const doc = await FlightInstance.findOneAndUpdate(
    { routeId, instanceKey },
    {
      $setOnInsert: {
        routeId,
        instanceKey,
        airlineCode: flightData.airlineCode || '6E',
        airlineName: flightData.airlineName || 'IndiGo',
        flightNumber: flightData.flightNumber,
        travelDate: flightData.travelDate,
        travelDateObj: new Date(`${flightData.travelDate}T00:00:00+05:30`),
        departureTime: flightData.departureTime,
        arrivalTime: flightData.arrivalTime,
        departureTimestamp: flightData.departureTimestamp,
        arrivalTimestamp: flightData.arrivalTimestamp,
        originCode: flightData.originCode,
        destinationCode: flightData.destinationCode,
        stops: flightData.stops,
        durationMinutes: flightData.durationMinutes,
        segments: flightData.segments || [],
        firstDiscoveredAt: now,
      },
      $set: {
        currentAvailabilityStatus: flightData.currentAvailabilityStatus || 'available',
        sourceType: flightData.sourceType || 'MOCK_PROVIDER',
        lastSeenAt: now,
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    }
  ).lean();

  return doc;
}

async function listByRoute(routeId, options = {}) {
  const {
    travelDate,
    stops = 'all',
    search,
    status = 'all',
    sortBy = 'travelDate',
    sortOrder = 'asc',
    page = 1,
    limit = 50,
  } = options;

  const todayIST = getISTDateString();
  const filter = {
    routeId,
    travelDate: { $gte: todayIST },
  };

  if (travelDate) {
    filter.travelDate = travelDate;
  }

  if (stops === 'nonstop') {
    filter.stops = 0;
  } else if (stops === 'connecting') {
    filter.stops = { $gt: 0 };
  }

  if (status !== 'all') {
    filter.currentAvailabilityStatus = status;
  }

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { flightNumber: regex },
      { 'segments.flightNumber': regex },
      { 'segments.originCode': regex },
      { 'segments.destinationCode': regex },
    ];
  }

  const direction = sortOrder === 'desc' ? -1 : 1;
  const sortMap = {
    price: { 'fareSummary.latestPrice': direction, departureTimestamp: 1 },
    departureTime: { departureTimestamp: direction },
    duration: { durationMinutes: direction, departureTimestamp: 1 },
    travelDate: { travelDate: direction, departureTimestamp: 1 },
  };

  const skip = (page - 1) * limit;

  const [flights, total, availableDatesAgg] = await Promise.all([
    FlightInstance.find(filter)
      .sort(sortMap[sortBy] || sortMap.travelDate)
      .skip(skip)
      .limit(limit)
      .lean(),
    FlightInstance.countDocuments(filter),
    FlightInstance.aggregate([
      { $match: { routeId: new (require('mongoose').Types.ObjectId)(routeId), travelDate: { $gte: todayIST } } },
      {
        $group: {
          _id: '$travelDate',
          flightCount: { $sum: 1 },
          minPrice: { $min: '$fareSummary.latestPrice' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  return {
    flights,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
    upcomingDates: availableDatesAgg.map((d) => ({
      travelDate: d._id,
      flightCount: d.flightCount,
      minPrice: d.minPrice,
    })),
  };
}

async function findById(flightId) {
  return FlightInstance.findById(flightId).lean();
}

async function findByRouteAndDate(routeId, travelDate) {
  return FlightInstance.find({ routeId, travelDate }).lean();
}

async function countRouteCoverage(routeId) {
  const todayIST = getISTDateString();
  const [totalFlights, distinctDates] = await Promise.all([
    FlightInstance.countDocuments({ routeId, travelDate: { $gte: todayIST } }),
    FlightInstance.distinct('travelDate', { routeId, travelDate: { $gte: todayIST } }),
  ]);
  return {
    discoveredFlightsCount: totalFlights,
    discoveredDatesCount: distinctDates.length,
  };
}

async function markMissingAsUnavailable(routeId, travelDate, seenInstanceKeys) {
  return FlightInstance.updateMany(
    {
      routeId,
      travelDate,
      instanceKey: { $nin: seenInstanceKeys },
      currentAvailabilityStatus: 'available',
    },
    { $set: { currentAvailabilityStatus: 'unavailable' } }
  );
}

module.exports = {
  upsertFlightInstance,
  listByRoute,
  findById,
  findByRouteAndDate,
  countRouteCoverage,
  markMissingAsUnavailable,
};
