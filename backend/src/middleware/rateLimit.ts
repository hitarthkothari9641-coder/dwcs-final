import { Request, Response, NextFunction } from 'express';

// Simple in-memory rate limiter (no external dep needed for event-scale usage)
const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimitEvents(limit = 60, windowMs = 60_000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip ?? 'unknown';
    const now = Date.now();

    const bucket = buckets.get(key);
    if (!bucket || now > bucket.reset) {
      buckets.set(key, { count: 1, reset: now + windowMs });
      return next();
    }

    if (bucket.count >= limit) {
      return res.status(429).json({ error: 'Too many requests — slow down, Commander.' });
    }

    bucket.count++;
    next();
  };
}

// Clean up expired buckets every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets.entries()) {
    if (now > bucket.reset) buckets.delete(key);
  }
}, 5 * 60 * 1000);
