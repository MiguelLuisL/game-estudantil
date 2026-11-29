// Resilient storage helper for browsers, PWAs, and file:// Android APK WebViews
// where localStorage may be disabled (domStorageEnabled=false) or restricted.

const MEMORY_STORE = new Map<string, string>();
const WINDOW_NAME_PREFIX = '__MALDICAO_STORAGE_V1__:';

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

export function safeGetStorageItem(key: string): string | null {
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

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {}

  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, value);
    }
  } catch {}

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
