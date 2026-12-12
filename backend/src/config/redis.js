const IORedis = require('ioredis');
const crypto = require('crypto');
const env = require('./env');
const logger = require('../utils/logger');

let sharedConnection = null;

function createRedisConnection(options = {}) {
  const client = new IORedis(env.redisUrl, {
    maxRetriesPerRequest: null, // Required by BullMQ
    enableReadyCheck: true,
    lazyConnect: options.lazyConnect ?? true,
    retryStrategy(times) {
      if (env.nodeEnv === 'test') return null;
      return Math.min(times * 500, 10000);
    },
    ...options,
  });

  client.on('error', (err) => {
    logger.warn('Redis connection error', { error: err.message });
  });

  return client;
}

function getSharedRedis() {
  if (!sharedConnection) {
    sharedConnection = createRedisConnection({ lazyConnect: true });
  }
  return sharedConnection;
}

async function closeSharedRedis() {
  if (sharedConnection) {
    try {
      await sharedConnection.quit();
    } catch {
      sharedConnection.disconnect();
    }
    sharedConnection = null;
  }
}

async function getRedisStatus() {
  try {
    const redis = getSharedRedis();
    if (redis.status === 'wait') {
      await redis.connect();
    }
    const pong = await redis.ping();
    return pong === 'PONG' ? 'connected' : 'degraded';
  } catch {
    return 'disconnected';
  }
}

/**
 * Acquires a Redis distributed lock using SET NX PX.
 * Returns lock token if acquired, or null if already locked.
 */
async function acquireDistributedLock(redisClient, lockKey, ttlMs = 120000) {
  if (!redisClient) return crypto.randomUUID();
  const token = crypto.randomUUID();
  const result = await redisClient.set(lockKey, token, 'PX', ttlMs, 'NX');
  return result === 'OK' ? token : null;
}

/**
 * Releases a Redis distributed lock safely only if the token matches.
 */
async function releaseDistributedLock(redisClient, lockKey, token) {
  if (!redisClient || !token) return true;
  const luaScript = `
    if redis.call("get", KEYS[1]) == ARGV[1] then
      return redis.call("del", KEYS[1])
    else
      return 0
    end
  `;
  const res = await redisClient.eval(luaScript, 1, lockKey, token);
  return res === 1;
}

module.exports = {
  createRedisConnection,
  getSharedRedis,
  closeSharedRedis,
  getRedisStatus,
  acquireDistributedLock,
  releaseDistributedLock,
};
