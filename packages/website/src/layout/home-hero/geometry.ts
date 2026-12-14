export interface Point {
  x: number;
  y: number;
}

export function curveY(from: Point, to: Point, bend = 0.5): string {
  const mid = from.y + (to.y - from.y) * bend;
  return `M${from.x},${from.y} C${from.x},${mid} ${to.x},${mid} ${to.x},${to.y}`;
}

export function spread(count: number, start: number, end: number): number[] {
  if (count === 1) return [(start + end) / 2];
  return Array.from({ length: count }, (_, index) => start + ((end - start) * index) / (count - 1));
}

export function pick<T>(items: readonly T[], index: number): T {
  const item = items[((index % items.length) + items.length) % items.length];
  if (item === undefined) throw new Error('There is no item to pick');
  return item;
}
