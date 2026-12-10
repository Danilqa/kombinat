import { match } from 'ts-pattern';

export function getNextDayBarIndex(key: string, index: number, count: number): number | null {
  return match(key)
    .with('ArrowLeft', () => Math.max(0, index - 1))
    .with('ArrowRight', () => Math.min(count - 1, index + 1))
    .with('Home', () => 0)
    .with('End', () => count - 1)
    .otherwise(() => null);
}
