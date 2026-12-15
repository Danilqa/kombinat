import { useLayoutEffect, useRef } from 'react';

export function useGradientLayout(isGradient: boolean) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!isGradient || !grid) return;
    const measure = () => {
      for (const line of grid.querySelectorAll<HTMLElement>(':scope > *')) {
        line.style.setProperty('--line-w', `${line.offsetWidth}px`);
        for (const piece of line.querySelectorAll<HTMLElement>('[data-piece]')) {
          piece.style.setProperty('--piece-x', `${piece.offsetLeft}px`);
        }
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => {
      observer.disconnect();
    };
  }, [isGradient]);
  return ref;
}
