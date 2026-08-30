// Simple in-memory rate limiter to slow down brute-force login attempts.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const attempts = new Map();

function checkRateLimit(key) {
  const entry = attempts.get(key);
  if (!entry) return { allowed: true };
  const now = Date.now();
  if (entry.blockedUntil) {
    if (entry.blockedUntil > now) {
      return { allowed: false, retryAfter: Math.ceil((entry.blockedUntil - now) / 1000) };
    }
    attempts.delete(key);
    return { allowed: true };
  }
  if (now - entry.first > WINDOW_MS) {
    attempts.delete(key);
    return { allowed: true };
  }
  return { allowed: true };
}

function recordFailedAttempt(key) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.first > WINDOW_MS) {
    attempts.set(key, { count: 1, first: now });
    return;
  }
  entry.count += 1;
  if (entry.count >= MAX_ATTEMPTS) {
    entry.blockedUntil = now + WINDOW_MS;
  }
}

function clearAttempts(key) {
  attempts.delete(key);
}

function getClientKey(request) {
  const forwarded = request.headers?.get?.('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.ip || 'unknown';
}

module.exports = { checkRateLimit, recordFailedAttempt, clearAttempts, getClientKey };
