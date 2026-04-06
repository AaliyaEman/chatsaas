import { LRUCache } from "lru-cache";

const rateMap = new LRUCache<string, number[]>({
  max: 500,
  ttl: 60_000,
});

export function rateLimit(userId: string, limit = 20): boolean {
  const hits = rateMap.get(userId) ?? [];
  const now = Date.now();
  const recent = hits.filter((t) => now - t < 60_000);
  if (recent.length >= limit) return false;
  rateMap.set(userId, [...recent, now]);
  return true;
}
