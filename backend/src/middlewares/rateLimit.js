import redis from '../utils/cache.js';

// Simple in-memory fallback store
const memoryStore = new Map();

// Periodic cleanup of expired records in memory store
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of memoryStore.entries()) {
    if (now > value.resetTime) {
      memoryStore.delete(key);
    }
  }
}, 30000);

export const createRateLimiter = (prefix, maxAttempts, windowSeconds) => {
  return async (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
    const userId = req.user?.id || 'anonymous';
    const key = `rate:${prefix}:${ip}:${userId}`;

    if (redis && redis.status === 'ready') {
      try {
        const attempts = await redis.incr(key);
        if (attempts === 1) {
          await redis.expire(key, windowSeconds);
        }
        if (attempts > maxAttempts) {
          return res.status(429).json({ error: `Quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.` });
        }
        return next();
      } catch (err) {
        console.warn(`[Rate Limit] Redis error on ${prefix}, fallback to memory:`, err.message);
      }
    }

    const now = Date.now();
    const record = memoryStore.get(key) || { count: 0, resetTime: now + (windowSeconds * 1000) };

    if (now > record.resetTime) {
      record.count = 1;
      record.resetTime = now + (windowSeconds * 1000);
    } else {
      record.count += 1;
    }
    
    memoryStore.set(key, record);

    if (record.count > maxAttempts) {
      return res.status(429).json({ error: `Quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.` });
    }
    next();
  };
};

// Define standard preconfigured rate limiters
export const joinRateLimiter = createRateLimiter('join', 5, 60);       // Max 5 join workspace actions/min
export const authRateLimiter = createRateLimiter('auth', 100, 60);      // Max 100 login/register attempts/min (increased for local dev environment)
export const uploadRateLimiter = createRateLimiter('upload', 8, 60);   // Max 8 file uploads/min
export const globalRateLimiter = createRateLimiter('global', 600, 60); // Increased from 120 to 600 to prevent false-positives in fast-refresh local dev
