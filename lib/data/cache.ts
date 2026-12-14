const store = new Map<string, { at: number; val: unknown }>();
const flight = new Map<string, Promise<unknown>>();
const MAX = 200;

/** TTL cache with in-flight de-duplication; serves stale data if a refresh fails. */
export async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.val as T;
  const running = flight.get(key);
  if (running) return running as Promise<T>;
  const p = fn()
    .then((val) => {
      store.delete(key);
      store.set(key, { at: Date.now(), val });
      if (store.size > MAX) store.delete(store.keys().next().value as string);
      return val;
    })
    .catch((e) => {
      if (hit) {
        store.set(key, { at: Date.now() - ttlMs + Math.min(ttlMs, 30_000), val: hit.val });
        return hit.val as T;
      }
      throw e;
    })
    .finally(() => flight.delete(key));
  flight.set(key, p);
  return p;
}

const hits = new Map<string, number[]>();

export function rateLimit(key: string, max: number, windowMs = 60_000) {
  const now = Date.now();
  if (hits.size > 1000) hits.clear();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) return false;
  hits.set(key, [...list, now]);
  return true;
}
