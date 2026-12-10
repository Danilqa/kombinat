interface ReachPoint {
  scrollY: number;
  reach: number;
}

export interface ReadingLine {
  points: ReachPoint[];
  maxScroll: number;
}

interface ReadingLineInput {
  anchor: number;
  viewportHeight: number;
  maxScroll: number;
  tops: readonly number[];
}

const SECOND_TOP_MARGIN = 2;
const SCROLL_TOLERANCE = 1;

export function toReadingLine({
  anchor,
  viewportHeight,
  maxScroll,
  tops,
}: ReadingLineInput): ReadingLine {
  const scrollEnd = Math.max(0, maxScroll);
  const tailStart = scrollEnd - (viewportHeight - anchor);
  const naturalStart = anchor + Math.max(0, -tailStart);
  const secondTop = tops[1];
  const start =
    secondTop === undefined ? naturalStart : Math.min(naturalStart, secondTop - SECOND_TOP_MARGIN);
  const head = naturalStart - start;
  const first = { scrollY: 0, reach: start };
  const last = { scrollY: scrollEnd, reach: scrollEnd + viewportHeight };
  if (scrollEnd === 0) return { points: [first], maxScroll: scrollEnd };
  if (head >= tailStart) {
    const spread = tops
      .slice(1)
      .map((top, index) => ({ scrollY: (scrollEnd * (index + 1)) / tops.length, reach: top }));
    return { points: [first, ...spread, last], maxScroll: scrollEnd };
  }
  const middle = [head, tailStart]
    .filter(scrollY => scrollY > 0)
    .map(scrollY => ({ scrollY, reach: scrollY + anchor }));
  return { points: [first, ...middle, last], maxScroll: scrollEnd };
}

function toReach({ points, maxScroll }: ReadingLine, scrollY: number): number {
  const clamped = Math.min(Math.max(scrollY, 0), maxScroll);
  const after = points.findIndex(point => point.scrollY >= clamped);
  const next = points[after];
  const previous = points[after - 1];
  if (next === undefined) return points.at(-1)?.reach ?? 0;
  if (previous === undefined) return next.reach;
  const share = (clamped - previous.scrollY) / (next.scrollY - previous.scrollY);
  return previous.reach + share * (next.reach - previous.reach);
}

export function toReadingLineTop(line: ReadingLine, scrollY: number): number {
  return toReach(line, scrollY) - scrollY;
}

export function findCurrentSection(
  tops: readonly number[],
  line: ReadingLine,
  scrollY: number,
): number {
  const reach = toReach(line, scrollY <= 0 ? 0 : scrollY + SCROLL_TOLERANCE);
  return Math.max(
    0,
    tops.findLastIndex(top => top <= reach),
  );
}

export function toScrollTarget(top: number, line: ReadingLine): number {
  const { points, maxScroll } = line;
  const after = points.findIndex(point => point.reach >= top);
  const next = points[after];
  const previous = points[after - 1];
  if (next === undefined) return maxScroll;
  if (previous === undefined) return 0;
  const share = (top - previous.reach) / (next.reach - previous.reach);
  const exact = previous.scrollY + share * (next.scrollY - previous.scrollY);
  return Math.min(Math.ceil(exact), maxScroll);
}
