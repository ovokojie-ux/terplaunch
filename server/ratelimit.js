// Simple in-memory, per-IP rate limiting (enough for a single server process).
const buckets = new Map();

export function rateLimit(name, max, windowMs) {
  return (req, res, next) => {
    const key = `${name}:${req.ip}`;
    const now = Date.now();
    const b = (buckets.get(key) || []).filter(t => now - t < windowMs);
    if (b.length >= max) return res.status(429).json({ error: 'Too many requests — please slow down and try again shortly.' });
    b.push(now); buckets.set(key, b);
    next();
  };
}
setInterval(() => { const now = Date.now(); for (const [k, v] of buckets) if (!v.some(t => now - t < 3600_000)) buckets.delete(k); }, 600_000).unref();
