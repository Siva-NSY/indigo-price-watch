const express = require('express');
const flightController = require('../controllers/flightController');
const analyticsController = require('../controllers/analyticsController');
const { validate } = require('../middlewares/validate');
const { flightHistoryQuerySchema } = require('../validators/flightValidator');

const router = express.Router();

router.get('/:id', flightController.getFlightById);
router.get('/:id/history', validate(flightHistoryQuerySchema, 'query'), analyticsController.getFlightHistory);
router.get('/:id/analytics', analyticsController.getFlightAnalytics);

module.exports = router;
