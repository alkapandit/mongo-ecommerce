import redis from "../config/redis";

/**
 * Best-effort cache helpers for read-through caching (product/category/
 * banner/discount/address listings, etc).
 *
 * Redis here is a cache, not the source of truth -- MongoDB is. If Redis is
 * down or a call errors out, these helpers swallow the error and fall back
 * to a safe default (a "miss") instead of throwing, so a Redis outage
 * degrades response times, not availability.
 *
 * Nothing in this app treats Redis as a source of truth any more: refresh
 * tokens live in `sessions` and OTP codes in `otps`, both in MongoDB. Order
 * idempotency uses these helpers too -- the unique index on
 * `Order.idempotencyKey` is the real guard, so the Redis reservation is only
 * an optimisation that saves a round trip.
 */

export const cacheGet = async (key: string): Promise<string | null> => {
  try {
    return await redis.get(key);
  } catch (error) {
    console.error(`⚠️ Cache GET failed for "${key}"`, error);
    return null;
  }
};

export const cacheSet = async (
  key: string,
  value: string,
  ttlSeconds: number,
): Promise<void> => {
  try {
    await redis.set(key, value, "EX", ttlSeconds);
  } catch (error) {
    console.error(`⚠️ Cache SET failed for "${key}"`, error);
  }
};

/**
 * Claims `key` only if nobody holds it (SET NX), for short-lived locks such
 * as the order idempotency reservation.
 *
 * Returns true when the claim succeeded -- and also when Redis could not be
 * reached. This fails open on purpose: an unreachable Redis must not block
 * the caller, and every user of this helper has a durable guard behind it.
 */
export const cacheSetNx = async (
  key: string,
  value: string,
  ttlSeconds: number,
): Promise<boolean> => {
  try {
    const reply = await redis.set(key, value, "EX", ttlSeconds, "NX");
    return reply === "OK";
  } catch (error) {
    console.error(`⚠️ Cache SET NX failed for "${key}", proceeding`, error);
    return true;
  }
};

export const cacheDel = async (...keys: string[]): Promise<void> => {
  if (keys.length === 0) return;
  try {
    await redis.del(...keys);
  } catch (error) {
    console.error(`⚠️ Cache DEL failed for [${keys.join(", ")}]`, error);
  }
};

/** Deletes every key matching a pattern, e.g. "products:*". */
export const cacheInvalidatePattern = async (pattern: string): Promise<void> => {
  try {
    const keys = await redis.keys(pattern);
    if (keys.length) {
      await redis.del(...keys);
    }
  } catch (error) {
    console.error(`⚠️ Cache invalidation failed for "${pattern}"`, error);
  }
};
