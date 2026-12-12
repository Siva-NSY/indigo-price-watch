const mongoose = require('mongoose');
const FlightInstance = require('../models/FlightInstance');
const PriceObservation = require('../models/PriceObservation');
const routeRepository = require('../repositories/routeRepository');
const flightRepository = require('../repositories/flightRepository');
const priceObservationRepository = require('../repositories/priceObservationRepository');
const { NotFoundError } = require('../utils/errors');
const { getISTDateString, resolveHistoryRangeBounds } = require('../utils/time');

function computeSummaryFromObservations(observations) {
  if (!observations || observations.length === 0) {
    return {
      latestPrice: null,
      lowestPrice: null,
      highestPrice: null,
      initialPrice: null,
      absoluteChange: 0,
      percentageChange: 0,
      observationCount: 0,
      firstObservedAt: null,
      lastObservedAt: null,
    };
  }

  const initial = observations[0];
  const latest = observations[observations.length - 1];
  let lowest = initial.price;
  let highest = initial.price;

  for (const obs of observations) {
    if (obs.price < lowest) lowest = obs.price;
    if (obs.price > highest) highest = obs.price;
  }

  const absoluteChange = latest.price - initial.price;
  const percentageChange =
    initial.price > 0 ? Number(((absoluteChange / initial.price) * 100).toFixed(2)) : 0;

  return {
    currency: latest.currency || 'INR',
    fareType: latest.fareType || 'Saver',
    passengerCount: latest.passengerCount || 1,
    taxIncluded: latest.taxIncluded !== undefined ? latest.taxIncluded : true,
    latestPrice: latest.price,
    lowestPrice: lowest,
    highestPrice: highest,
    initialPrice: initial.price,
    absoluteChange,
    percentageChange,
    observationCount: observations.length,
    firstObservedAt: initial.recordedAt,
    lastObservedAt: latest.recordedAt,
  };
}

/**
 * Recomputes fareSummary for all flights of a route in one grouped aggregation + bulkWrite,
 * avoiding N+1 queries and avoiding full table scans during user reads.
 */
async function updateRouteFlightSummaries(routeId) {
  const objectId = new mongoose.Types.ObjectId(routeId);

  const grouped = await PriceObservation.aggregate([
    { $match: { routeId: objectId, availabilityStatus: 'available' } },
    { $sort: { recordedAt: 1 } },
    {
      $group: {
        _id: '$flightInstanceId',
        initialPrice: { $first: '$price' },
        latestPrice: { $last: '$price' },
        lowestPrice: { $min: '$price' },
        highestPrice: { $max: '$price' },
        observationCount: { $sum: 1 },
        firstObservedAt: { $first: '$recordedAt' },
        lastObservedAt: { $last: '$recordedAt' },
        currency: { $last: '$currency' },
        fareType: { $last: '$fareType' },
        passengerCount: { $last: '$passengerCount' },
        taxIncluded: { $last: '$taxIncluded' },
      },
    },
  ]);

  if (grouped.length === 0) return { updatedCount: 0 };

  const ops = grouped.map((g) => {
    const absoluteChange = g.latestPrice - g.initialPrice;
    const percentageChange =
      g.initialPrice > 0 ? Number(((absoluteChange / g.initialPrice) * 100).toFixed(2)) : 0;

    return {
      updateOne: {
        filter: { _id: g._id },
        update: {
          $set: {
            fareSummary: {
              currency: g.currency || 'INR',
              fareType: g.fareType || 'Saver',
              passengerCount: g.passengerCount || 1,
              taxIncluded: g.taxIncluded !== undefined ? g.taxIncluded : true,
              latestPrice: g.latestPrice,
              lowestPrice: g.lowestPrice,
              highestPrice: g.highestPrice,
              initialPrice: g.initialPrice,
              absoluteChange,
              percentageChange,
              observationCount: g.observationCount,
              firstObservedAt: g.firstObservedAt,
              lastObservedAt: g.lastObservedAt,
            },
          },
        },
      },
    };
  });

  await FlightInstance.bulkWrite(ops);
  return { updatedCount: ops.length };
}

async function recalculateFlightSummary(flightInstanceId) {
  const obs = await priceObservationRepository.getHistoryForFlight(flightInstanceId);
  const summary = computeSummaryFromObservations(obs);
  await FlightInstance.findByIdAndUpdate(flightInstanceId, { $set: { fareSummary: summary } });
  return summary;
}

async function getFlightHistoryWithStats(flightId, { range = 'ALL', from, to, fareType } = {}) {
  const flight = await flightRepository.findById(flightId);
  if (!flight) {
    throw new NotFoundError('Flight instance not found');
  }

  const bounds = resolveHistoryRangeBounds({ range, from, to });
  const observations = await priceObservationRepository.getHistoryForFlight(flightId, {
    startDate: bounds.startDate,
    endDate: bounds.endDate,
    fareType,
  });

  const periodStats = computeSummaryFromObservations(observations);

  return {
    flight,
    range: bounds.range,
    appliedWindow: {
      from: bounds.startDate ? bounds.startDate.toISOString() : null,
      to: bounds.endDate ? bounds.endDate.toISOString() : null,
    },
    observations: observations.map((o) => ({
      _id: o._id,
      price: o.price,
      currency: o.currency,
      fareType: o.fareType,
      passengerCount: o.passengerCount,
      taxIncluded: o.taxIncluded,
      recordedAt: o.recordedAt,
      observationDate: o.observationDate,
      source: o.source,
      availabilityStatus: o.availabilityStatus,
    })),
    periodStats,
    allTimeStats: flight.fareSummary || periodStats,
  };
}

async function getFlightAnalytics(flightId) {
  const flight = await flightRepository.findById(flightId);
  if (!flight) {
    throw new NotFoundError('Flight instance not found');
  }
  const route = await routeRepository.findById(flight.routeId);
  const allObs = await priceObservationRepository.getHistoryForFlight(flightId);
  const allTimeStats = computeSummaryFromObservations(allObs);

  const calcWindowStats = (days) => {
    const cutoff = new Date(Date.now() - days * 86400000);
    return computeSummaryFromObservations(allObs.filter((o) => new Date(o.recordedAt) >= cutoff));
  };

  return {
    flight,
    route,
    summary: allTimeStats,
    movements: {
      last3Days: calcWindowStats(3),
      last7Days: calcWindowStats(7),
      last30Days: calcWindowStats(30),
    },
  };
}

async function getRouteAnalytics(routeId) {
  const route = await routeRepository.findById(routeId);
  if (!route) {
    throw new NotFoundError('Tracked route not found');
  }

  const todayIST = getISTDateString();
  const upcomingFlights = await FlightInstance.find({
    routeId,
    travelDate: { $gte: todayIST },
    'fareSummary.latestPrice': { $ne: null },
  })
    .sort({ 'fareSummary.latestPrice': 1 })
    .lean();

  const cheapestFlight = upcomingFlights[0] || null;
  const highestFlight =
    upcomingFlights.length > 0 ? upcomingFlights[upcomingFlights.length - 1] : null;

  // Trend across upcoming travel dates
  const byDateMap = new Map();
  for (const f of upcomingFlights) {
    const price = f.fareSummary?.latestPrice;
    if (price === null || price === undefined) continue;
    if (!byDateMap.has(f.travelDate)) {
      byDateMap.set(f.travelDate, {
        travelDate: f.travelDate,
        prices: [],
        nonstopPrices: [],
        connectingPrices: [],
      });
    }
    const entry = byDateMap.get(f.travelDate);
    entry.prices.push(price);
    if (f.stops === 0) entry.nonstopPrices.push(price);
    else entry.connectingPrices.push(price);
  }

  const dateTrends = Array.from(byDateMap.values())
    .sort((a, b) => a.travelDate.localeCompare(b.travelDate))
    .map((d) => ({
      travelDate: d.travelDate,
      minPrice: Math.min(...d.prices),
      avgPrice: Math.round(d.prices.reduce((acc, v) => acc + v, 0) / d.prices.length),
      maxPrice: Math.max(...d.prices),
      flightCount: d.prices.length,
      minNonstopPrice: d.nonstopPrices.length ? Math.min(...d.nonstopPrices) : null,
      minConnectingPrice: d.connectingPrices.length ? Math.min(...d.connectingPrices) : null,
    }));

  // Price distribution histogram (5 buckets)
  const prices = upcomingFlights.map((f) => f.fareSummary.latestPrice);
  const distribution = [];
  if (prices.length > 0) {
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const step = Math.max(Math.ceil((maxP - minP) / 5), 500);
    for (let i = 0; i < 5; i += 1) {
      const low = minP + i * step;
      const high = low + step;
      const count = prices.filter((p) => (i === 4 ? p >= low && p <= Math.max(high, maxP) : p >= low && p < high)).length;
      distribution.push({
        rangeLabel: `₹${Math.round(low).toLocaleString('en-IN')}–₹${Math.round(high).toLocaleString('en-IN')}`,
        low: Math.round(low),
        high: Math.round(high),
        count,
      });
    }
  }

  // Top 15 flights comparison for chart/table
  const flightComparisons = upcomingFlights.slice(0, 20).map((f) => ({
    _id: f._id,
    flightNumber: f.flightNumber,
    travelDate: f.travelDate,
    departureTime: f.departureTime,
    arrivalTime: f.arrivalTime,
    stops: f.stops,
    durationMinutes: f.durationMinutes,
    latestPrice: f.fareSummary.latestPrice,
    lowestPrice: f.fareSummary.lowestPrice,
    highestPrice: f.fareSummary.highestPrice,
    percentageChange: f.fareSummary.percentageChange,
    observationCount: f.fareSummary.observationCount,
  }));

  return {
    route,
    totalPricedFlights: upcomingFlights.length,
    cheapestFlight,
    highestFlight,
    averageObservedPrice: prices.length
      ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)
      : null,
    dateTrends,
    distribution,
    flightComparisons,
  };
}

module.exports = {
  computeSummaryFromObservations,
  updateRouteFlightSummaries,
  recalculateFlightSummary,
  getFlightHistoryWithStats,
  getFlightAnalytics,
  getRouteAnalytics,
};
