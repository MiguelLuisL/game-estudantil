// Resilient storage helper for browsers, PWAs, and file:// Android APK WebViews
// where localStorage may be disabled (domStorageEnabled=false) or restricted.
//
// Data is written to the first channel that actually works: localStorage,
// then sessionStorage, and only as a last resort to an in-memory map mirrored
// in `window.name`. Reads still probe every channel so data written by older
// versions (which wrote to all of them) keeps loading.

const MEMORY_STORE = new Map<string, string>();
const WINDOW_NAME_PREFIX = '__MALDICAO_STORAGE_V1__:';

type StorageChannel = 'local' | 'session' | 'memory';

let resolvedChannel: StorageChannel | null = null;

function readWindowNameMap(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    if (typeof window.name === 'string' && window.name.startsWith(WINDOW_NAME_PREFIX)) {
      const parsed = JSON.parse(window.name.slice(WINDOW_NAME_PREFIX.length));
      if (parsed && typeof parsed === 'object') {
        return parsed as Record<string, string>;
      }
    }
  } catch {}
  return {};
}

function writeWindowNameMap(map: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = WINDOW_NAME_PREFIX + JSON.stringify(map);
    // Keep window.name under ~512KB to avoid WebView memory bloat
    if (serialized.length < 524288) {
      window.name = serialized;
    }
  } catch {}
}

function probeStorage(kind: 'localStorage' | 'sessionStorage'): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const store = window[kind];
    if (!store) return false;
    const probeKey = '__maldicao_storage_probe__';
    store.setItem(probeKey, '1');
    const readable = store.getItem(probeKey) === '1';
    store.removeItem(probeKey);
    return readable;
  } catch {
    return false;
  }
}

function getChannel(): StorageChannel {
  if (resolvedChannel) return resolvedChannel;
  if (probeStorage('localStorage')) {
    resolvedChannel = 'local';
  } else if (probeStorage('sessionStorage')) {
    resolvedChannel = 'session';
  } else {
    resolvedChannel = 'memory';
  }
  return resolvedChannel;
}

function writeToChannel(channel: StorageChannel, key: string, value: string): boolean {
  if (channel === 'memory' || typeof window === 'undefined') return false;
  try {
    const store = channel === 'local' ? window.localStorage : window.sessionStorage;
    if (!store) return false;
    store.setItem(key, value);
    return store.getItem(key) === value;
  } catch {
    return false;
  }
}

export function safeGetStorageItem(key: string): string | null {
  // Probe every channel (newest first) so saves written by older builds, or
  // before storage availability changed, are never lost.
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const val = window.localStorage.getItem(key);
      if (val !== null) {
        MEMORY_STORE.set(key, val);
        return val;
      }
    }
  } catch {}

  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const val = window.sessionStorage.getItem(key);
      if (val !== null) {
        MEMORY_STORE.set(key, val);
        return val;
      }
    }
  } catch {}

  if (MEMORY_STORE.has(key)) {
    return MEMORY_STORE.get(key) ?? null;
  }

  const wnMap = readWindowNameMap();
  if (typeof wnMap[key] === 'string') {
    MEMORY_STORE.set(key, wnMap[key]);
    return wnMap[key];
  }

  return null;
}

export function safeSetStorageItem(key: string, value: string): void {
  MEMORY_STORE.set(key, value);

  const channel = getChannel();
  if (writeToChannel(channel, key, value)) return;

  // Active channel failed at write time (e.g. quota exceeded): try the other
  // real storage before falling back to `window.name`.
  const fallbackChannel: StorageChannel = channel === 'local' ? 'session' : 'local';
  if (writeToChannel(fallbackChannel, key, value)) {
    resolvedChannel = fallbackChannel;
    return;
  }

  resolvedChannel = 'memory';
  const wnMap = readWindowNameMap();
  wnMap[key] = value;
  writeWindowNameMap(wnMap);
}

export function safeRemoveStorageItem(key: string): void {
  MEMORY_STORE.delete(key);

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {}

  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(key);
    }
  } catch {}

  const wnMap = readWindowNameMap();
  if (key in wnMap) {
    delete wnMap[key];
    writeWindowNameMap(wnMap);
  }
}
