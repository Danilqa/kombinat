import type { CSSProperties, ReactNode } from 'react';
import { cn } from 'design-system';
import { Box } from 'design-system/primitives';
import type { Point } from './geometry';

type Anchor = 'left' | 'right' | 'center' | 'top' | 'bottom';

const ANCHOR_TRANSLATES: Record<Anchor, string> = {
  left: '0 -50%',
  right: '-100% -50%',
  center: '-50% -50%',
  top: '-50% 0',
  bottom: '-50% -100%',
};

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
