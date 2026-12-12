const env = require('../config/env');
const { UnauthorizedError } = require('../utils/errors');

function requireAdminAuth(req, _res, next) {
  const headerKey = req.headers['x-admin-key'];
  const authHeader = req.headers.authorization;
  const bearerKey = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const providedKey = headerKey || bearerKey;

  if (!providedKey || providedKey !== env.adminApiKey) {
    return next(new UnauthorizedError('Valid administrative API key required'));
  }
  return next();
}

module.exports = { requireAdminAuth };
