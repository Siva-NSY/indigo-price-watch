/**
 * Recursively strips MongoDB query operator keys (starting with '$' or containing '.')
 * from user-supplied request bodies, queries, and params to prevent NoSQL injection.
 */
function stripUnsafeKeys(value) {
  if (Array.isArray(value)) {
    return value.map(stripUnsafeKeys);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = stripUnsafeKeys(val);
    }
    return clean;
  }
  return value;
}

function mongoSanitize(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = stripUnsafeKeys(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = stripUnsafeKeys(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = stripUnsafeKeys(req.params);
  }
  next();
}

module.exports = { mongoSanitize, stripUnsafeKeys };
