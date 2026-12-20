import { useLayoutEffect, useRef, type RefObject } from 'react';

interface TabScroll {
  top: number;
  isAtBottom: boolean;
}

function checkIsAtBottom(): boolean {
  return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1;
}

function getTabStart(row: HTMLElement): number {
  const parentTop = row.parentElement?.getBoundingClientRect().top ?? 0;
  const stickyTop = Number.parseFloat(getComputedStyle(row).top);
  return parentTop + window.scrollY - (Number.isNaN(stickyTop) ? 0 : stickyTop);
}

function scrollToTab(row: HTMLElement, saved: TabScroll | undefined, before: number | null) {
  const tabs = row.parentElement;
  if (!tabs) return;
  tabs.style.minHeight = '';
  const page = document.documentElement;
  const top =
    saved === undefined
      ? Math.min(before ?? window.scrollY, getTabStart(row))
      : saved.isAtBottom
        ? page.scrollHeight - window.innerHeight
        : saved.top;
  if (top + window.innerHeight > page.scrollHeight) {
    const tabsTop = window.scrollY + tabs.getBoundingClientRect().top;
    tabs.style.minHeight = `${top + window.innerHeight - tabsTop}px`;
  }
  window.scrollTo({ top, behavior: 'instant' });
}

// A tab opens where it was left, or at its start when the page was below it, from its first frame.
// The tabs keep the height to get there, as a tab whose sections load later starts shorter.
export function useTabScroll(tab: string, rowRef: RefObject<HTMLElement | null>): () => void {
  const scrolls = useRef(new Map<string, TabScroll>());
  const shownTab = useRef(tab);
  const scrollBefore = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (shownTab.current === tab) return;
    shownTab.current = tab;
    const before = scrollBefore.current;
    scrollBefore.current = null;
    const row = rowRef.current;
    const saved = scrolls.current.get(tab);
    if (!row) return;
    scrollToTab(row, saved, before);
    // Again once the tab's sections have laid out, in case they moved the place.
    const frame = requestAnimationFrame(() => scrollToTab(row, saved, before));
    return () => cancelAnimationFrame(frame);
  }, [tab, rowRef]);

  return () => {
    scrollBefore.current = window.scrollY;
    scrolls.current.set(shownTab.current, { top: window.scrollY, isAtBottom: checkIsAtBottom() });
  };
}
