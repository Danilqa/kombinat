import { useSyncExternalStore } from 'react';

const pageValues = new Map<string, boolean>();
const listeners = new Set<() => void>();

function readStoredBoolean(key: string, fallback: boolean): boolean {
  const pageValue = pageValues.get(key);
  if (pageValue !== undefined) return pageValue;
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : stored === 'true';
  } catch {
    return fallback;
  }
}

function notifyListeners() {
  for (const listener of listeners) listener();
}

function syncFromOtherTab(event: StorageEvent) {
  if (event.key === null) pageValues.clear();
  else pageValues.delete(event.key);
  notifyListeners();
}

function subscribeToStoredBooleans(onChange: () => void): () => void {
  if (listeners.size === 0) window.addEventListener('storage', syncFromOtherTab);
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0) window.removeEventListener('storage', syncFromOtherTab);
  };
}

export function useStoredBoolean(
  key: string,
  fallback: boolean,
): [boolean, (value: boolean) => void] {
  const value = useSyncExternalStore(
    subscribeToStoredBooleans,
    () => readStoredBoolean(key, fallback),
    () => fallback,
  );
  function update(next: boolean) {
    pageValues.set(key, next);
    try {
      localStorage.setItem(key, String(next));
    } catch {
      // Storage is blocked: the value lasts for this page only.
    }
    notifyListeners();
  }
  return [value, update];
}
