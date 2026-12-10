import * as React from 'react';
import { tv } from '../utils';

type StatusDotTone = 'positive' | 'negative' | 'warning' | 'info' | 'ghost';

const statusDotVariants = tv({
  slots: {
    dot: 'size-1.5 rounded-full forced-colors:bg-[CanvasText]',
    ping: 'absolute inline-flex size-full rounded-full opacity-75 motion-safe:animate-ping',
    pingingDot:
      'relative inline-flex size-1.5 rounded-full transition-colors duration-lg forced-colors:bg-[CanvasText]',
  },
  variants: {
    tone: {
      positive: { dot: 'bg-positive', ping: 'bg-positive', pingingDot: 'bg-positive' },
      negative: { dot: 'bg-negative', ping: 'bg-negative', pingingDot: 'bg-negative' },
      warning: { dot: 'bg-warning', ping: 'bg-warning', pingingDot: 'bg-warning' },
      info: { dot: 'bg-info', ping: 'bg-info', pingingDot: 'bg-info' },
      ghost: { dot: 'bg-fg-faint', ping: 'bg-fg-faint', pingingDot: 'bg-fg-faint' },
    },
    isLowercaseAligned: {
      true: { dot: 'translate-y-[0.045em]' },
      false: {},
    },
  },
});

interface StatusDotProps extends React.ComponentProps<'span'> {
  tone: StatusDotTone;
  isLowercaseAligned?: boolean;
}

function StatusDot({ tone, isLowercaseAligned = false, className, ...props }: StatusDotProps) {
  return (
    <span
      className={statusDotVariants({ tone, isLowercaseAligned }).dot({ className })}
      {...props}
    />
  );
}

interface PingingStatusDotProps extends StatusDotProps {
  isPinging: boolean;
}

// Keeps a box for the ring while the ring is off, so the dot stays the same element when the ring
// comes and goes and its colour can fade.
function PingingStatusDot({ tone, isPinging, className, ...props }: PingingStatusDotProps) {
  const { ping, pingingDot } = statusDotVariants({ tone });
  return (
    <span className="relative flex size-1.5 shrink-0" {...props}>
      {isPinging && <span className={ping()} />}
      <span className={pingingDot({ className })} />
    </span>
  );
}

export { PingingStatusDot, StatusDot, type StatusDotTone };
