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
 * Do NOT use these for data where Redis itself is the source of truth
 * (OTP codes, refresh tokens, order idempotency reservations) -- those
 * should keep calling `redis` directly so failures surface as errors.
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
