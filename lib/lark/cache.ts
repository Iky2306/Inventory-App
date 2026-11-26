/**
 * Memory Cache sederhana untuk data Lark Sheets
 *
 * Cache TTL:
 * - DB_Monitoring: 30-60 detik
 * - MasterIN: 10-30 menit
 * - Users: 1-5 menit
 *
 * Cache dibuang (invalidate) setelah operasi tulis.
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

/**
 * Ambil data dari cache jika masih valid
 */
export function getCache<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

/**
 * Simpan data ke cache dengan TTL (dalam detik)
 */
export function setCache<T>(key: string, data: T, ttlSeconds: number): void {
  cache.set(key, {
    data,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

/**
 * Hapus satu entry cache
 */
export function invalidateCache(key: string): void {
  cache.delete(key);
}

/**
 * Hapus semua cache yang key-nya diawali prefix tertentu
 */
export function invalidateCacheByPrefix(prefix: string): void {
  for (const key of Array.from(cache.keys())) {
    if (key.startsWith(prefix)) {
      cache.delete(key);
    }
  }
}

/**
 * Hapus seluruh cache
 */
export function clearAllCache(): void {
  cache.clear();
}

// Cache keys
export const CACHE_KEYS = {
  MONITORING: "monitoring",
  MASTER: "master",
  USERS: "users",
} as const;

// Cache TTL (detik)
export const CACHE_TTL = {
  MONITORING: 45,     // 30-60 detik
  MASTER: 20 * 60,    // 20 menit
  USERS: 3 * 60,      // 3 menit
} as const;

