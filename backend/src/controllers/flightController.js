const flightService = require('../services/flightService');

async function getRouteFlights(req, res, next) {
  try {
    const result = await flightService.getFlightsForRoute(req.params.id, req.query);
    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function getFlightById(req, res, next) {
  try {
    const result = await flightService.getFlightDetails(req.params.id);
    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getRouteFlights,
  getFlightById,
};
