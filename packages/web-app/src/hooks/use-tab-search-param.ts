import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useLocation, useSearchParams } from 'react-router';

function getHeadersHeight(): number {
  const style = getComputedStyle(document.documentElement);
  const appHeader = Number.parseFloat(style.getPropertyValue('--app-header-height'));
  const pageHeader = Number.parseFloat(style.getPropertyValue('--page-header-height'));
  return (Number.isNaN(appHeader) ? 0 : appHeader) + (Number.isNaN(pageHeader) ? 0 : pageHeader);
}

// New results start under the sticky headers and fill the screen below them, so a shorter list
// does not pull the page and its headers up under the pointer.
function keepResultsInView(results: HTMLElement, scrollBefore: number) {
  results.style.minHeight = '';
  const resultsTop = window.scrollY + results.getBoundingClientRect().top;
  const top = Math.max(0, Math.min(scrollBefore, resultsTop - getHeadersHeight()));
  if (top > 0) results.style.minHeight = `${top + window.innerHeight - resultsTop}px`;
  if (window.scrollY !== top) window.scrollTo({ top, behavior: 'instant' });
}

// The first tab is the default and keeps the URL clean. Switching replaces the history entry, so
// arrowing through the tabs does not fill the back button. With resultsRef, the results below
// stay in view when the tab changes.
export function useTabSearchParam<Tab extends string>(
  tabs: readonly [Tab, ...Tab[]],
  param = 'tab',
  resultsRef?: RefObject<HTMLElement | null>,
): [Tab, (tab: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const state: unknown = useLocation().state;
  const [defaultTab] = tabs;
  const tab = tabs.find(candidate => candidate === searchParams.get(param)) ?? defaultTab;
  const scrollBefore = useRef<number | null>(null);

  useLayoutEffect(() => {
    const results = resultsRef?.current;
    const top = scrollBefore.current;
    scrollBefore.current = null;
    if (!results || top === null) return;
    keepResultsInView(results, top);
  }, [tab, resultsRef]);

  function setTab(next: string) {
    scrollBefore.current = window.scrollY;
    setSearchParams(
      params => {
        if (next === defaultTab) params.delete(param);
        else params.set(param, next);
        return params;
      },
      { replace: true, state },
    );
  }

  return [tab, setTab];
}
