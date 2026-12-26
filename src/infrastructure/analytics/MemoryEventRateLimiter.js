const EventRateLimiter = require('../../analytics/EventRateLimiter');

class MemoryEventRateLimiter extends EventRateLimiter {
  constructor({
    maxRequests = 60,
    windowMs = 60_000,
    maxKeys = 10_000,
    now = () => new Date(),
  } = {}) {
    super();
    this._maxRequests = maxRequests;
    this._windowMs = windowMs;
    this._maxKeys = maxKeys;
    this._now = now;
    this._buckets = new Map();
  }

  _prune(nowMs) {
    for (const [key, entry] of this._buckets.entries()) {
      if (entry.resetAt <= nowMs) {
        this._buckets.delete(key);
      }
    }
  }

  consume(key) {
    const nowMs = this._now().getTime();
    if (this._buckets.size >= this._maxKeys) {
      this._prune(nowMs);
    }

    const existing = this._buckets.get(key);
    if (!existing || existing.resetAt <= nowMs) {
      if (this._buckets.size >= this._maxKeys) {
        const oldestKey = this._buckets.keys().next().value;
        this._buckets.delete(oldestKey);
      }
      this._buckets.set(key, { count: 1, resetAt: nowMs + this._windowMs });
      return true;
    }

    if (existing.count >= this._maxRequests) {
      return false;
    }

    existing.count += 1;
    return true;
  }
}

module.exports = MemoryEventRateLimiter;
