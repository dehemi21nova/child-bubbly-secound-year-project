// Bounded, process-local fixed-window throttling. Do not trust forwarded IP headers.
function createAuthRateLimiter({ max = 12, maxPerIp = 120, windowMs = 60_000,
    maxBuckets = 10_000, now = Date.now } = {}) {
    let windowEnd = 0;
    const accounts = new Map();
    const addresses = new Map();
    return (req, res, next) => {
        const time = now();
        if (time >= windowEnd) {
            windowEnd = time + windowMs;
            accounts.clear();
            addresses.clear();
        }
        const ip = req.ip || req.socket?.remoteAddress || 'unknown';
        const identifier = typeof req.body?.identifier === 'string'
            ? req.body.identifier.trim().slice(0, 254).toLowerCase() : '';
        const key = JSON.stringify([ip, identifier]);
        const blocked = (addresses.get(ip) || 0) >= maxPerIp ||
            (accounts.get(key) || 0) >= max ||
            (!addresses.has(ip) && addresses.size >= maxBuckets) ||
            (!accounts.has(key) && accounts.size >= maxBuckets);
        if (blocked) {
            res.set('Retry-After', String(Math.max(1, Math.ceil((windowEnd - time) / 1000))));
            return res.status(429).json({ success: false, message: 'Too many attempts. Please try again shortly.' });
        }
        addresses.set(ip, (addresses.get(ip) || 0) + 1);
        accounts.set(key, (accounts.get(key) || 0) + 1);
        next();
    };
}
module.exports = { createAuthRateLimiter };
