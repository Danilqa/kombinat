import { useLayoutEffect, useRef } from 'react';

function measureLine(line: HTMLElement) {
  const pieces = Array.from(line.querySelectorAll<HTMLElement>('[data-piece]'), piece => ({
    piece,
    left: piece.offsetLeft,
  }));
  return { line, width: line.offsetWidth, pieces };
}

export function useGradientLayout(isGradient: boolean) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!isGradient || !grid) return;
    // Every size is read before any is written, so the browser lays the title out once.
    const measure = () => {
      const lines = Array.from(grid.querySelectorAll<HTMLElement>(':scope > *'), measureLine);
      for (const { line, width, pieces } of lines) {
        line.style.setProperty('--line-w', `${width}px`);
        for (const { piece, left } of pieces) piece.style.setProperty('--piece-x', `${left}px`);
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
