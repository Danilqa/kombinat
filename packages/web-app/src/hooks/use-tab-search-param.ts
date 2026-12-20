import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { useLocation, useSearchParams } from 'react-router';

interface TabPlace {
  top: number;
  isAtBottom: boolean;
}

interface TabSearchParamOptions {
  // A tab opens where it was left, as a run's transcript does, instead of at its start.
  isKeepingPlaces?: boolean;
  // The tabs show one page with other numbers, as the periods of Insights do, so the scroll stays.
  isOnePage?: boolean;
}

function getHeadersHeight(): number {
  const style = getComputedStyle(document.documentElement);
  const appHeader = Number.parseFloat(style.getPropertyValue('--app-header-height'));
  const pageHeader = Number.parseFloat(style.getPropertyValue('--page-header-height'));
  return (Number.isNaN(appHeader) ? 0 : appHeader) + (Number.isNaN(pageHeader) ? 0 : pageHeader);
}

function readPlace(): TabPlace {
  const page = document.documentElement;
  return {
    top: window.scrollY,
    isAtBottom: window.innerHeight + window.scrollY >= page.scrollHeight - 1,
  };
}

let releaseRoom = () => {};

// Room after the footer, so the page can stay where it is over a panel too short to reach the
// bottom of the screen, and the footer still follows the panel. It shrinks as the page scrolls
// back up, and goes once the page is tall enough without it.
function holdRoom(height: number) {
  const page = document.documentElement;
  let heldHeight = height;
  const shrink = () => {
    if (page.scrollHeight > heldHeight) {
      releaseRoom();
      return;
    }
    heldHeight = Math.min(heldHeight, Math.ceil(window.scrollY + window.innerHeight));
    page.style.minHeight = `${heldHeight}px`;
  };
  page.style.minHeight = `${heldHeight}px`;
  window.addEventListener('scroll', shrink, { passive: true });
  releaseRoom = () => {
    window.removeEventListener('scroll', shrink);
    page.style.minHeight = '';
  };
}

// The tabs or filters stay where they are on screen. Once the page is scrolled past the start of
// the panels, they stay stuck under the headers, and the new panel opens at its start or where it
// was left.
function placePanels(panels: HTMLElement, scrollBefore: number, place: TabPlace | undefined) {
  releaseRoom();
  const page = document.documentElement;
  const panelsTop = window.scrollY + panels.getBoundingClientRect().top;
  const start = Math.max(0, panelsTop - getHeadersHeight());
  const end = page.scrollHeight - window.innerHeight;
  const isPastStart = scrollBefore >= start - 1;
  const placeTop = place === undefined ? start : place.isAtBottom ? end : place.top;
  const top = isPastStart ? Math.max(start, placeTop) : scrollBefore;
  if (top > end) holdRoom(Math.ceil(top + window.innerHeight));
  if (window.scrollY !== top) window.scrollTo({ top, behavior: 'instant' });
}

// The first tab is the default and keeps the URL clean. Switching replaces the history entry, so
// arrowing through the tabs does not fill the back button. With panelsRef, the tabs stay under
// the pointer when a panel of another height opens.
export function useTabSearchParam<Tab extends string>(
  tabs: readonly [Tab, ...Tab[]],
  param = 'tab',
  panelsRef?: RefObject<HTMLElement | null>,
  { isKeepingPlaces = false, isOnePage = false }: TabSearchParamOptions = {},
): [Tab, (tab: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const state: unknown = useLocation().state;
  const [defaultTab] = tabs;
  const tab = tabs.find(candidate => candidate === searchParams.get(param)) ?? defaultTab;
  const shownTab = useRef(tab);
  const scrollBefore = useRef<number | null>(null);
  const places = useRef(new Map<string, TabPlace>());

  useLayoutEffect(() => {
    if (shownTab.current === tab) return;
    shownTab.current = tab;
    const before = scrollBefore.current ?? window.scrollY;
    scrollBefore.current = null;
    const panels = panelsRef?.current;
    if (panels) placePanels(panels, before, places.current.get(tab));
  }, [tab, panelsRef]);

  useEffect(() => () => releaseRoom(), []);

  function setTab(next: string) {
    scrollBefore.current = window.scrollY;
    const place = readPlace();
    if (isKeepingPlaces) places.current.set(tab, place);
    if (isOnePage) places.current.set(next, place);
    // From the address, which a change still in its transition has already set: the params of
    // this render would undo it.
    const params = new URLSearchParams(window.location.search);
    if (next === defaultTab) params.delete(param);
    else params.set(param, next);
    setSearchParams(params, { replace: true, state });
  }

  return [tab, setTab];
}
