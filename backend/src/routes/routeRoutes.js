const express = require('express');
const routeController = require('../controllers/routeController');
const flightController = require('../controllers/flightController');
const analyticsController = require('../controllers/analyticsController');
const { validate } = require('../middlewares/validate');
const {
  createRouteSchema,
  listRoutesQuerySchema,
  searchRoutesQuerySchema,
} = require('../validators/routeValidator');
const { routeFlightsQuerySchema } = require('../validators/flightValidator');

const router = express.Router();

router.post('/', validate(createRouteSchema, 'body'), routeController.createRoute);
router.get('/', validate(listRoutesQuerySchema, 'query'), routeController.listRoutes);
router.get('/search', validate(searchRoutesQuerySchema, 'query'), routeController.searchRoutes);
router.get('/:id', routeController.getRouteById);
router.get('/:id/flights', validate(routeFlightsQuerySchema, 'query'), flightController.getRouteFlights);
router.get('/:id/analytics', analyticsController.getRouteAnalytics);

module.exports = router;
