const express = require('express');
const adminController = require('../controllers/adminController');
const { requireAdminAuth } = require('../middlewares/adminAuth');

const router = express.Router();

router.use(requireAdminAuth);

router.get('/jobs', adminController.getJobs);
router.get('/jobs/failed', adminController.getFailedJobs);
router.post('/routes/:id/pause', adminController.pauseRoute);
router.post('/routes/:id/resume', adminController.resumeRoute);
router.post('/routes/:id/collect', adminController.triggerRouteCollection);

module.exports = router;
