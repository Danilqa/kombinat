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

export function useTabScroll(tab: string, rowRef: RefObject<HTMLElement | null>): () => void {
  const scrolls = useRef(new Map<string, TabScroll>());
  const shownTab = useRef(tab);

  useLayoutEffect(() => {
    if (shownTab.current === tab) return;
    shownTab.current = tab;
    const saved = scrolls.current.get(tab);
    const frame = requestAnimationFrame(() => {
      const row = rowRef.current;
      if (saved !== undefined) {
        const top = saved.isAtBottom ? document.documentElement.scrollHeight : saved.top;
        window.scrollTo({ top, behavior: 'instant' });
      } else if (row !== null) {
        window.scrollTo({ top: Math.min(window.scrollY, getTabStart(row)), behavior: 'instant' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [tab, rowRef]);

  return () => {
    scrolls.current.set(shownTab.current, { top: window.scrollY, isAtBottom: checkIsAtBottom() });
  };
}
