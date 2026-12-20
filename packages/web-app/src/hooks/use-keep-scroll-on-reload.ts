import { useEffect, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router';

const STORAGE_PREFIX = 'kombinat:scroll-at:';
const RETURN_TYPES = new Set(['reload', 'back_forward']);
const GIVE_UP_MS = 10_000;
const HIDE_UP_TO_MS = 1000;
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

export function useKeepScrollOnReload(mainId: string) {
  const { key, pathname } = useLocation();
  const storageKey = `${STORAGE_PREFIX}${key}:${pathname}`;
  const [firstStorageKey] = useState(storageKey);

  useEffect(() => {
    const save = () => saveTop(storageKey);
    window.addEventListener('pagehide', save);
    return () => window.removeEventListener('pagehide', save);
  }, [storageKey]);

  useLayoutEffect(() => {
    const top = checkIsReturn() ? readSavedTop(firstStorageKey) : 0;
    if (top <= 0) return;
    history.scrollRestoration = 'manual';
    let placedTop: number | null = null;
    const main = document.getElementById(mainId);
    let hideTimeout: ReturnType<typeof setTimeout> | undefined;
    const show = () => main?.removeAttribute('data-page-loading');
    const place = () => {
      if (checkIsScrolledByOther()) {
        stop();
        return;
      }
      if (main?.querySelector('[data-page-loading]')) return;
      const maxTop = document.documentElement.scrollHeight - window.innerHeight;
      const isTallEnough = maxTop >= top;
      if (!isTallEnough && hideTimeout === undefined) {
        main?.setAttribute('data-page-loading', '');
        hideTimeout = setTimeout(show, HIDE_UP_TO_MS);
      }
      placedTop = Math.min(top, maxTop);
      if (window.scrollY !== placedTop) window.scrollTo(0, placedTop);
      if (isTallEnough) stop();
    };
    // Mutations fire before paint, so the place's rows draw in that frame; sizes catch a font swap.
    const mutations = new MutationObserver(place);
    const resizes = new ResizeObserver(place);
    const checkIsScrolledByOther = () =>
      placedTop !== null && Math.abs(window.scrollY - placedTop) > 1;
    const stopOnOtherScroll = () => {
      if (checkIsScrolledByOther()) stop();
    };
    const timeout = setTimeout(stop, GIVE_UP_MS);
    function stop() {
      show();
      clearTimeout(hideTimeout);
      mutations.disconnect();
      resizes.disconnect();
      clearTimeout(timeout);
      history.scrollRestoration = 'auto';
      window.removeEventListener('scroll', stopOnOtherScroll);
      for (const type of USER_SCROLL_EVENTS) window.removeEventListener(type, stop);
    }
    window.addEventListener('scroll', stopOnOtherScroll, { passive: true });
    for (const type of USER_SCROLL_EVENTS) window.addEventListener(type, stop, { passive: true });
    mutations.observe(document.body, { childList: true, subtree: true });
    resizes.observe(document.body);
    place();
    return stop;
  }, [firstStorageKey, mainId]);
}
