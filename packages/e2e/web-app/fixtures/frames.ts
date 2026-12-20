import type { Locator } from '@playwright/test';

type Edge = 'top' | 'bottom';

// The places an edge of an element takes, one per animation frame that moves it, from now until it
// has moved and then stayed still for half a second. A jump is two places, a glide is many.
export function recordMove(
  locator: Locator,
  edge: Edge = 'top',
  timeoutMs = 5000,
): Promise<number[]> {
  return locator.evaluate(
    (element, [side, timeout]) =>
      new Promise<number[]>(resolve => {
        const readEdge = () => Math.round(element.getBoundingClientRect()[side]);
        const tops = [readEdge()];
        const start = performance.now();
        let stillSince = start;
        const read = () => {
          const now = performance.now();
          const top = readEdge();
          if (top !== tops.at(-1)) {
            tops.push(top);
            stillSince = now;
          }
          const isSettled = tops.length > 1 && now - stillSince > 500;
          if (isSettled || now - start > timeout) resolve(tops);
          else requestAnimationFrame(read);
        };
        requestAnimationFrame(read);
      }),
    [edge, timeoutMs] as const,
  );
}
