const TrackingJob = require('../models/TrackingJob');
const { updateRouteFlightSummaries } = require('../analytics/analyticsService');
const { acquireDistributedLock, releaseDistributedLock } = require('../config/redis');

async function processAnalyticsUpdateJob(job, { redisClient = null } = {}) {
  const startMs = Date.now();
  const { routeId } = job.data || {};
  if (!routeId) {
    return { skipped: true, reason: 'missing-routeId' };
  }

  const lockKey = `lock:analytics-update:${routeId}`;
  const lockToken = await acquireDistributedLock(redisClient, lockKey, 120000);
  if (!lockToken) {
    return { skipped: true, reason: 'lock-held' };
  }

  try {
    await TrackingJob.findOneAndUpdate(
      { routeId, jobType: 'ANALYTICS_UPDATE' },
      {
        $setOnInsert: { routeId, jobType: 'ANALYTICS_UPDATE' },
        $set: { status: 'running', lastRunAt: new Date(), queueMessageId: String(job.id) },
      },
      { upsert: true }
    );

    const result = await updateRouteFlightSummaries(routeId);
    const durationMs = Date.now() - startMs;

    await TrackingJob.findOneAndUpdate(
      { routeId, jobType: 'ANALYTICS_UPDATE' },
      {
        $set: {
          status: 'completed',
          lastSuccessfulRun: new Date(),
          failureCount: 0,
          lastError: null,
          lastDurationMs: durationMs,
          metadata: result,
        },
      }
    );

    return result;
  } catch (err) {
    await TrackingJob.findOneAndUpdate(
      { routeId, jobType: 'ANALYTICS_UPDATE' },
      {
        $setOnInsert: { routeId, jobType: 'ANALYTICS_UPDATE' },
        $set: {
          status: 'failed',
          lastError: err.message,
          lastDurationMs: Date.now() - startMs,
        },
        $inc: { failureCount: 1 },
      },
      { upsert: true }
    );
    throw err;
  } finally {
    await releaseDistributedLock(redisClient, lockKey, lockToken);
  }
}

module.exports = { processAnalyticsUpdateJob };

