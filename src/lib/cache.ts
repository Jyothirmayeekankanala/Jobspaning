import Redis from "ioredis";

let client: Redis | null = null;

function getRedis(): Redis | null {
  if (!process.env.REDIS_URL) return null;
  if (!client) {
    client = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 1, lazyConnect: true });
    client.on("error", (err) => console.warn("[cache] redis error:", err.message));
  }
  return client;
}

/**
 * Read-through cache. If Redis is unavailable the app still works, just uncached.
 * Returns whether the value came from cache so the API can expose it (useful in DevTools).
 */
export async function cached<T>(
  key: string,
  ttlSeconds: number,
  load: () => Promise<T>,
): Promise<{ value: T; hit: boolean }> {
  const redis = getRedis();
  if (redis) {
    try {
      const raw = await redis.get(key);
      if (raw) return { value: JSON.parse(raw) as T, hit: true };
    } catch {
      /* fall through to loader */
    }
  }
  const value = await load();
  if (redis) redis.set(key, JSON.stringify(value), "EX", ttlSeconds).catch(() => {});
  return { value, hit: false };
}
