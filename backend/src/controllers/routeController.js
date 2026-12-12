const routeService = require('../services/routeService');

async function createRoute(req, res, next) {
  try {
    const { originCode, destinationCode } = req.body;
    const { route, alreadyExists } = await routeService.createOrGetRoute({
      originCode,
      destinationCode,
    });

    res.status(alreadyExists ? 200 : 201).json({
      success: true,
      data: {
        route,
        alreadyExists,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listRoutes(req, res, next) {
  try {
    const { page, limit } = req.query;
    const result = await routeService.getRoutes({ page, limit });
    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function searchRoutes(req, res, next) {
  try {
    const { q } = req.query;
    const result = await routeService.searchRoutes(q);
    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function getRouteById(req, res, next) {
  try {
    const route = await routeService.getRouteById(req.params.id);
    res.json({
      success: true,
      data: { route },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createRoute,
  listRoutes,
  searchRoutes,
  getRouteById,
};
