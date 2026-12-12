const { z } = require('zod');

const routeFlightsQuerySchema = z.object({
  travelDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  stops: z.enum(['all', 'nonstop', 'connecting']).default('all'),
  search: z.string().trim().max(60).optional(),
  status: z.enum(['all', 'available', 'unavailable']).default('all'),
  sortBy: z.enum(['price', 'departureTime', 'duration', 'travelDate']).default('travelDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

const flightHistoryQuerySchema = z.object({
  range: z.enum(['3D', '1W', '1M', '2M', '3M', '6M', '1Y', 'ALL']).default('ALL'),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  fareType: z.string().trim().max(40).optional(),
});

module.exports = {
  routeFlightsQuerySchema,
  flightHistoryQuerySchema,
};
