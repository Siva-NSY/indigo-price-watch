const env = require('../config/env');

function formatLog(level, message, meta = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  };
  return JSON.stringify(entry);
}

const logger = {
  info(message, meta) {
    if (env.nodeEnv !== 'test') {
      console.log(formatLog('info', message, meta));
    }
  },
  warn(message, meta) {
    if (env.nodeEnv !== 'test') {
      console.warn(formatLog('warn', message, meta));
    }
  },
  error(message, meta) {
    if (env.nodeEnv !== 'test') {
      console.error(formatLog('error', message, meta));
    }
  },
  debug(message, meta) {
    if (env.nodeEnv === 'development') {
      console.debug(formatLog('debug', message, meta));
    }
  },
};

module.exports = logger;
