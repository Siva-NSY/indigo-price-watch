const TrackingJob = require('../models/TrackingJob');
const routeRepository = require('../repositories/routeRepository');
const { getQueueMetrics, enqueuePriceCollection } = require('../queues/provider');
const { NotFoundError } = require('../utils/errors');

async function getJobs(_req, res, next) {
  try {
    const [jobs, queueMetrics] = await Promise.all([
      TrackingJob.find()
        .populate('routeId', 'originCode destinationCode status')
        .sort({ updatedAt: -1 })
        .limit(100)
        .lean(),
      getQueueMetrics(),
    ]);

    res.json({
      success: true,
      data: {
        jobs,
        queueMetrics,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getFailedJobs(_req, res, next) {
  try {
    const failedJobs = await TrackingJob.find({
      $or: [{ status: 'failed' }, { failureCount: { $gt: 0 } }],
    })
      .populate('routeId', 'originCode destinationCode status')
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

    res.json({
      success: true,
      data: { failedJobs },
    });
  } catch (err) {
    next(err);
  }
}

async function pauseRoute(req, res, next) {
  try {
    const route = await routeRepository.updateStatus(req.params.id, 'paused');
    if (!route) throw new NotFoundError('Tracked route not found');
    res.json({ success: true, data: { route } });
  } catch (err) {
    next(err);
  }
}

async function resumeRoute(req, res, next) {
  try {
    const route = await routeRepository.updateStatus(req.params.id, 'active');
    if (!route) throw new NotFoundError('Tracked route not found');
    res.json({ success: true, data: { route } });
  } catch (err) {
    next(err);
  }
}

async function triggerRouteCollection(req, res, next) {
  try {
    const route = await routeRepository.findById(req.params.id);
    if (!route) throw new NotFoundError('Tracked route not found');
    const job = await enqueuePriceCollection(route._id, { reason: 'admin-manual', force: true });
    res.status(202).json({
      success: true,
      data: {
        queued: true,
        queueMessageId: job.id,
        routeId: String(route._id),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getJobs,
  getFailedJobs,
  pauseRoute,
  resumeRoute,
  triggerRouteCollection,
};

