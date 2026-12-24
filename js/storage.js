/**
 * JSON in browser storage. Storage can be blocked or full, so nothing here throws.
 */

export function readJson(key, fallback = null, area = 'localStorage') {
  try {
    const raw = globalThis[area].getItem(key);
    return raw === null ? fallback : JSON.parse(raw) ?? fallback;
  } catch {
    return fallback;
  }
}

/** @returns {boolean} whether the value was stored */
export function writeJson(key, value, area = 'localStorage') {
  try {
    globalThis[area].setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key, area = 'localStorage') {
  try {
    globalThis[area].removeItem(key);
  } catch {
    // Nothing stored, nothing to remove
  }
}

export function listKeys(prefix) {
  try {
    const storage = globalThis.localStorage;
    return Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((key) => key.startsWith(prefix));
  } catch {
    return [];
  }
}
