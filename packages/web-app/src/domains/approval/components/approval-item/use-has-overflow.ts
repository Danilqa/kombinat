import { useState, type RefCallback } from 'react';

export function useHasOverflow(): [boolean, RefCallback<HTMLElement>] {
  const [hasOverflow, setHasOverflow] = useState(false);

  function observeOverflow(element: HTMLElement) {
    const observer = new ResizeObserver(() =>
      setHasOverflow(element.scrollHeight > element.clientHeight + 1),
    );
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  }

  return [hasOverflow, observeOverflow];
}
