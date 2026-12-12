const { z } = require('zod');

const createRouteSchema = z.object({
  originCode: z
    .string({ required_error: 'Origin airport code is required' })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Origin airport code must be a 3-letter IATA code'),
  destinationCode: z
    .string({ required_error: 'Destination airport code is required' })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Destination airport code must be a 3-letter IATA code'),
});

const listRoutesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
});

const searchRoutesQuerySchema = z.object({
  q: z.string().trim().max(120).default(''),
});

module.exports = {
  createRouteSchema,
  listRoutesQuerySchema,
  searchRoutesQuerySchema,
};
