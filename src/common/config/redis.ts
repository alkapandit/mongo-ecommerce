import Redis from "ioredis";

const globalForRedis = global as unknown as {
  redis?: Redis;
};

const redis =
  globalForRedis.redis ??
  new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    // Cap the backoff so a recovered Redis is picked up within ~3s.
    retryStrategy: (times) => Math.min(times * 200, 3000),
  });

/**
 * The client retries forever, and every failed attempt emits `error`. Log the
 * first failure of each outage and stay quiet until it reconnects, otherwise
 * one unreachable Redis buries every other log line.
 */
let loggedDisconnect = false;

redis.on("connect", () => {
  console.log("✅ Redis Connected");
  loggedDisconnect = false;
});

redis.on("error", (err) => {
  if (loggedDisconnect) return;
  loggedDisconnect = true;
  console.error(
    "❌ Redis unavailable -- continuing without cache. Further errors suppressed until it reconnects.",
    err instanceof Error ? err.message : err,
  );
});

if (process.env.NODE_ENV !== "production") {
  globalForRedis.redis = redis;
}

export default redis;
