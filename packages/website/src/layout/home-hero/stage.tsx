import type { CSSProperties, ReactNode } from 'react';
import { cn } from 'design-system';
import { Box } from 'design-system/primitives';

export interface Point {
  x: number;
  y: number;
}

type Anchor = 'left' | 'right' | 'center' | 'top' | 'bottom';

// One cycle of the diagram: beams run into the hub, it lights up, beams run out.
const CYCLE_S = 4.8;
// The beam keyframes travel for the first 40% of the cycle.
export const TRAVEL_S = CYCLE_S * 0.4;
export const PLAY_CLASS = 'paused group-data-active/diagram:running';

const ANCHOR_TRANSLATES: Record<Anchor, string> = {
  left: '0 -50%',
  right: '-100% -50%',
  center: '-50% -50%',
  top: '-50% 0',
  bottom: '-50% -100%',
};

interface StageProps {
  width: number;
  height: number;
  className?: string;
  children: ReactNode;
}

export function Stage({ width, height, className, children }: StageProps) {
  return (
    <Box className={cn('relative mx-auto shrink-0', className)} style={{ width, height }}>
      {children}
    </Box>
  );
}

interface ResponsiveStageProps {
  desktop: ReactNode;
  phone: ReactNode;
}

export function ResponsiveStage({ desktop, phone }: ResponsiveStageProps) {
  return (
    <>
      <Box className="max-lg:hidden">{desktop}</Box>
      <Box className="lg:hidden">{phone}</Box>
    </>
  );
}

interface PlaceProps {
  at: Point;
  anchor?: Anchor;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function Place({ at, anchor = 'center', className, style, children }: PlaceProps) {
  return (
    <Box
      className={cn('absolute', className)}
      style={{ left: at.x, top: at.y, translate: ANCHOR_TRANSLATES[anchor], ...style }}
    >
      {children}
    </Box>
  );
}

interface WiresProps {
  width: number;
  height: number;
  className?: string;
  children: ReactNode;
}

export function Wires({ width, height, className, children }: WiresProps) {
  return (
    <svg
      aria-hidden="true"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      className={cn('pointer-events-none absolute inset-0 overflow-visible', className)}
    >
      {children}
    </svg>
  );
}

interface WireProps {
  d: string;
  delay: number;
  length?: number;
}

const BEAM_COLOR = 'var(--color-fg)';

export function Wire({ d, delay, length = 16 }: WireProps) {
  return (
    <g>
      <path d={d} stroke="var(--color-line)" strokeWidth={1} />
      <path
        d={d}
        pathLength={100}
        stroke={BEAM_COLOR}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeDasharray={`${length} ${200 - length}`}
        strokeDashoffset={length}
        className={cn('motion-safe:animate-beam motion-reduce:hidden', PLAY_CLASS)}
        style={{
          animationDelay: `${delay}s`,
          filter: `drop-shadow(0 0 4px ${BEAM_COLOR})`,
        }}
      />
    </g>
  );
}

interface FlashProps {
  delay: number;
  className?: string;
  style?: CSSProperties;
}

// A glow over a node that flares when a beam leaves or reaches it.
export function Flash({ delay, className, style }: FlashProps) {
  return (
    <Box
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 opacity-0 motion-safe:animate-flash',
        PLAY_CLASS,
        className,
      )}
      style={{ animationDelay: `${delay}s`, ...style }}
    />
  );
}

export function curveY(from: Point, to: Point, bend = 0.5): string {
  const mid = from.y + (to.y - from.y) * bend;
  return `M${from.x},${from.y} C${from.x},${mid} ${to.x},${mid} ${to.x},${to.y}`;
}

export function spread(count: number, start: number, end: number): number[] {
  if (count === 1) return [(start + end) / 2];
  return Array.from({ length: count }, (_, index) => start + ((end - start) * index) / (count - 1));
}

// The item at an index, counted round the list, so a layout of any length can reuse a few items.
export function pick<T>(items: readonly T[], index: number): T {
  const item = items[((index % items.length) + items.length) % items.length];
  if (item === undefined) throw new Error('There is no item to pick');
  return item;
}
