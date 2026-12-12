const mongoose = require('mongoose');

const TrackingJobSchema = new mongoose.Schema(
  {
    routeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
      index: true,
    },
    jobType: {
      type: String,
      enum: ['ROUTE_DISCOVERY', 'PRICE_COLLECTION', 'ANALYTICS_UPDATE'],
      required: true,
    },
    status: {
      type: String,
      enum: ['scheduled', 'running', 'completed', 'failed', 'paused'],
      default: 'scheduled',
      index: true,
    },
    queueMessageId: { type: String, default: null },
    nextRunAt: { type: Date, default: null },
    lastRunAt: { type: Date, default: null },
    lastSuccessfulRun: { type: Date, default: null },
    failureCount: { type: Number, default: 0 },
    lastError: { type: String, default: null },
    lastDurationMs: { type: Number, default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
    collection: 'tracking_jobs',
  }
);

TrackingJobSchema.index({ routeId: 1, jobType: 1 });
TrackingJobSchema.index({ status: 1, nextRunAt: 1 });

module.exports = mongoose.model('TrackingJob', TrackingJobSchema);

