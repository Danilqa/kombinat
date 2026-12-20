import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';

const STORAGE_PREFIX = 'kombinat:scroll-at:';
const RETURN_TYPES = new Set(['reload', 'back_forward']);
const GIVE_UP_MS = 10_000;
const USER_SCROLL_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'];

function checkIsReturn(): boolean {
  return performance
    .getEntriesByType('navigation')
    .some(entry => entry instanceof PerformanceNavigationTiming && RETURN_TYPES.has(entry.type));
}

function readSavedTop(storageKey: string): number {
  try {
    return Number(sessionStorage.getItem(storageKey));
  } catch {
    return 0;
  }
}

function saveTop(storageKey: string) {
  try {
    sessionStorage.setItem(storageKey, String(Math.round(window.scrollY)));
  } catch {
    return;
  }
}

// The browser restores the scroll before the data has loaded, when the page is still too short.
export function useKeepScrollOnReload() {
  const { key, pathname } = useLocation();
  const storageKey = `${STORAGE_PREFIX}${key}:${pathname}`;
  const [firstStorageKey] = useState(storageKey);

  useEffect(() => {
    const save = () => saveTop(storageKey);
    window.addEventListener('pagehide', save);
    return () => window.removeEventListener('pagehide', save);
  }, [storageKey]);

  useEffect(() => {
    const top = checkIsReturn() ? readSavedTop(firstStorageKey) : 0;
    if (top <= 0) return;
    const observer = new ResizeObserver(() => {
      const maxTop = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo(0, Math.min(top, maxTop));
      if (maxTop >= top) stop();
    });
    const timeout = setTimeout(stop, GIVE_UP_MS);
    function stop() {
      observer.disconnect();
      clearTimeout(timeout);
      for (const type of USER_SCROLL_EVENTS) window.removeEventListener(type, stop);
    }
    for (const type of USER_SCROLL_EVENTS) window.addEventListener(type, stop, { passive: true });
    observer.observe(document.body);
    return stop;
  }, [firstStorageKey]);
}
