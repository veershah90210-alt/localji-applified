import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = '@localji_cache:';
const memoryCache = new Map();

/**
 * Reads cached data from in-memory Map first, falling back to AsyncStorage.
 * Returns { data, isFresh } or null if missing.
 */
export const getCached = async (key, maxAgeMs = 60000) => {
  const mem = memoryCache.get(key);
  if (mem) {
    return {
      data: mem.data,
      isFresh: Date.now() - mem.ts < maxAgeMs,
    };
  }
  try {
    const raw = await AsyncStorage.getItem(`${PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.data === undefined) return null;
    memoryCache.set(key, parsed);
    return {
      data: parsed.data,
      isFresh: Date.now() - (parsed.ts || 0) < maxAgeMs,
    };
  } catch (_e) {
    return null;
  }
};

/**
 * Writes data with timestamp to both in-memory Map and AsyncStorage.
 */
export const setCached = async (key, data) => {
  const entry = { data, ts: Date.now() };
  memoryCache.set(key, entry);
  try {
    await AsyncStorage.setItem(`${PREFIX}${key}`, JSON.stringify(entry));
  } catch (_e) {
    // Ignore storage quota errors
  }
};

/**
 * Invalidates all cached entries whose key starts with prefix.
 */
export const invalidateCache = async (prefix = '') => {
  for (const k of memoryCache.keys()) {
    if (!prefix || k.startsWith(prefix)) {
      memoryCache.delete(k);
    }
  }
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const targets = allKeys.filter(k =>
      k.startsWith(`${PREFIX}${prefix}`),
    );
    if (targets.length > 0) {
      await AsyncStorage.multiRemove(targets);
    }
  } catch (_e) {
    // Ignore
  }
};
