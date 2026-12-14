import type { CSSProperties } from 'react';
import { cn } from 'design-system';
import { Box } from 'design-system/primitives';
import { PLAY_CLASS } from './timing';

interface FlashProps {
  delay: number;
  className?: string;
  style?: CSSProperties;
}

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
