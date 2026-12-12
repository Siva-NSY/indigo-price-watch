const analyticsService = require('../analytics/analyticsService');

async function getFlightHistory(req, res, next) {
  try {
    const { range, from, to, fareType } = req.query;
    const result = await analyticsService.getFlightHistoryWithStats(req.params.id, {
      range,
      from,
      to,
      fareType,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function getFlightAnalytics(req, res, next) {
  try {
    const result = await analyticsService.getFlightAnalytics(req.params.id);
    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function getRouteAnalytics(req, res, next) {
  try {
    const result = await analyticsService.getRouteAnalytics(req.params.id);
    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getFlightHistory,
  getFlightAnalytics,
  getRouteAnalytics,
};
