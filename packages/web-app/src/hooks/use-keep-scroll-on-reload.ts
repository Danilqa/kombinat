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
    let placedTop: number | null = null;
    const observer = new ResizeObserver(() => {
      const maxTop = document.documentElement.scrollHeight - window.innerHeight;
      placedTop = Math.min(top, maxTop);
      window.scrollTo(0, placedTop);
      if (maxTop >= top) stop();
    });
    // A scroll that is not this one's, such as a drag of the scrollbar, takes over.
    const stopOnOtherScroll = () => {
      if (placedTop !== null && Math.abs(window.scrollY - placedTop) > 1) stop();
    };
    const timeout = setTimeout(stop, GIVE_UP_MS);
    function stop() {
      observer.disconnect();
      clearTimeout(timeout);
      window.removeEventListener('scroll', stopOnOtherScroll);
      for (const type of USER_SCROLL_EVENTS) window.removeEventListener(type, stop);
    }
    window.addEventListener('scroll', stopOnOtherScroll, { passive: true });
    for (const type of USER_SCROLL_EVENTS) window.addEventListener(type, stop, { passive: true });
    observer.observe(document.body);
    return stop;
  }, [firstStorageKey]);
}
