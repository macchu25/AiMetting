import Redis from 'ioredis';

// Redis client — falls back gracefully if Redis is not running
let redis = null;

try {
  redis = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined,
    lazyConnect: true,
    enableOfflineQueue: false,
    retryStrategy: (times) => {
      if (times > 3) return null; // Stop retrying after 3 attempts
      return Math.min(times * 500, 2000);
    }
  });

  redis.on('error', (err) => {
    // Silently handle connection errors — app runs without cache
    if (err.code !== 'ECONNREFUSED' && err.code !== 'ENOTFOUND') {
      console.warn('[Redis] Error:', err.message);
    }
  });

  redis.on('connect', () => console.log('[Redis] Connected — caching enabled.'));

  await redis.connect().catch(() => {
    console.warn('[Redis] Not available — running without cache (OK for development).');
    redis = null;
  });
} catch {
  redis = null;
}

export const cache = {
  /**
   * Get a cached value. Returns null if cache miss or Redis unavailable.
   */
  async get(key) {
    if (!redis) return null;
    try {
      const val = await redis.get(key);
      return val ? JSON.parse(val) : null;
    } catch {
      return null;
    }
  },

  /**
   * Set a value in cache with optional TTL in seconds (default: 30s)
   */
  async set(key, value, ttl = 30) {
    if (!redis) return;
    try {
      await redis.setex(key, ttl, JSON.stringify(value));
    } catch {
      // ignore
    }
  },

  /**
   * Invalidate (delete) one or more cache keys.
   */
  async del(...keys) {
    if (!redis) return;
    try {
      await redis.del(...keys);
    } catch {
      // ignore
    }
  },

  /**
   * Delete all keys matching a pattern (e.g. "workspace:abc:*")
   */
  async delPattern(pattern) {
    if (!redis) return;
    try {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) await redis.del(...keys);
    } catch {
      // ignore
    }
  }
};

export default redis;
