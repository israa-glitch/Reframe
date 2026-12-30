const hits = new Map();

// Simple in-memory limit per IP address. Fine for a demo on one server;
// a real deployment needs a shared store such as Redis.
export function isRateLimited(req, name, limit, windowMs = 60_000) {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
    const key = `${name}:${ip}`;
    const now = Date.now();

    if (hits.size > 5000) hits.clear();

    const recent = (hits.get(key) || []).filter((time) => now - time < windowMs);
    recent.push(now);
    hits.set(key, recent);

    return recent.length > limit;
}
