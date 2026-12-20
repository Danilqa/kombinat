import { useEffect, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router';

const STORAGE_PREFIX = 'kombinat:scroll-at:';
const RETURN_TYPES = new Set(['reload', 'back_forward']);
const GIVE_UP_MS = 10_000;
// A page that stays shorter than its place, such as a list with fewer rows now, shows after this.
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

// The browser restores the scroll before the data has loaded, when the page is still too short, and
// a list shows at the wrong place until it is moved. Until the page is tall enough for its place,
// `main` counts as loading, hidden with the footer, so the page shows once, at its place.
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
      // The page's loading state is as tall as the screen, so a place in it would move the page twice.
      if (main?.querySelector('[data-page-loading]')) return;
      const maxTop = document.documentElement.scrollHeight - window.innerHeight;
      const isTallEnough = maxTop >= top;
      // At the bottom of a short list, the list loads its next rows.
      if (!isTallEnough && hideTimeout === undefined) {
        main?.setAttribute('data-page-loading', '');
        hideTimeout = setTimeout(show, HIDE_UP_TO_MS);
      }
      placedTop = Math.min(top, maxTop);
      if (window.scrollY !== placedTop) window.scrollTo(0, placedTop);
      if (isTallEnough) stop();
    };
    // Mutations are seen before the frame is drawn, so a list that follows the scroll draws the
    // rows of the place in that frame. Sizes catch what grows without them, such as a font swap.
    const mutations = new MutationObserver(place);
    const resizes = new ResizeObserver(place);
    // A scroll that is not this one's, such as a drag of the scrollbar, takes over.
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
