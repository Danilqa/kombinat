import type { CSSProperties, ReactNode } from 'react';
import { cn } from 'design-system';
import { PLAY_CLASS } from './timing';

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
// Out of the path by more than its round cap, so a beam at rest leaves no dot at either end.
const BEAM_PARK = 4;

interface BeamStyle extends CSSProperties {
  '--beam-start': number;
}

export function Wire({ d, delay, length = 16 }: WireProps) {
  const style: BeamStyle = {
    '--beam-start': length + BEAM_PARK,
    animationDelay: `${delay}s`,
    filter: `drop-shadow(0 0 4px ${BEAM_COLOR})`,
  };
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
        strokeDashoffset={length + BEAM_PARK}
        className={cn('motion-safe:animate-beam motion-reduce:hidden', PLAY_CLASS)}
        style={style}
      />
    </g>
  );
}
