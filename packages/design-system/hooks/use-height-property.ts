import type { RefCallback } from 'react';

function getRoot(): HTMLElement {
  return document.documentElement;
}

// Sticky parts read the heights of the sticky headers above them from these custom properties.
export function useHeightProperty(
  property: string,
  getTarget: (element: HTMLElement) => HTMLElement | null = getRoot,
): RefCallback<HTMLElement> {
  return element => {
    const target = element && getTarget(element);
    if (!element || !target) return;
    const update = () =>
      target.style.setProperty(property, `${element.getBoundingClientRect().height}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      observer.disconnect();
      target.style.removeProperty(property);
    };
  };
}
