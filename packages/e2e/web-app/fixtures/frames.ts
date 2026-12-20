import type { Locator, Page } from '@playwright/test';

type Edge = 'left' | 'right' | 'top' | 'bottom';

interface RecordMovesOptions {
  edges?: Edge[];
  isUntilStopped?: boolean;
}

const STOP_ATTRIBUTE = 'data-stop-recording';

export function recordMoves(
  locator: Locator,
  { edges = ['top'], isUntilStopped = false }: RecordMovesOptions = {},
): Promise<string[][]> {
  return locator.evaluateAll(
    (elements, [sides, isUntilStop, stopAttribute]) =>
      new Promise<string[][]>(resolve => {
        document.body.removeAttribute(stopAttribute);
        const read = (element: Element) => {
          const rect = element.getBoundingClientRect();
          return sides.map(side => Math.round(rect[side])).join(' ');
        };
        const places = elements.map(element => [read(element)]);
        const start = performance.now();
        let stillSince = start;
        const sample = () => {
          const now = performance.now();
          for (const [index, element] of elements.entries()) {
            const place = read(element);
            if (place === places[index]?.at(-1)) continue;
            places[index]?.push(place);
            stillSince = now;
          }
          const hasMoved = places.some(list => list.length > 1);
          const isDone = isUntilStop
            ? document.body.hasAttribute(stopAttribute)
            : (hasMoved && now - stillSince > 500) || now - start > 5000;
          if (isDone) resolve(places);
          else requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      }),
    [edges, isUntilStopped, STOP_ATTRIBUTE] as const,
  );
}

export function stopRecording(page: Page): Promise<void> {
  return page.evaluate(attribute => document.body.setAttribute(attribute, ''), STOP_ATTRIBUTE);
}
