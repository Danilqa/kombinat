import { useRef, type RefObject } from 'react';

// A shorter tab would shorten the page and pull the tab list away from the pointer. Before a tab
// opens, the tabs take the least height that lets the page keep its scroll.
export function useKeptTabsPosition<Element extends HTMLElement>(
  onTabChange: (tab: string) => void,
): [RefObject<Element | null>, (tab: string) => void] {
  const ref = useRef<Element>(null);

  function changeTab(tab: string) {
    const tabs = ref.current;
    if (tabs !== null) {
      const { top, bottom } = tabs.getBoundingClientRect();
      const belowTabs = document.documentElement.scrollHeight - window.scrollY - bottom;
      const leastHeight = Math.ceil(document.documentElement.clientHeight - top - belowTabs);
      tabs.style.minHeight = leastHeight > 0 ? `${leastHeight}px` : '';
    }
    onTabChange(tab);
  }

  return [ref, changeTab];
}
