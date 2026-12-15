import type { ReactNode } from 'react';
import { cn } from 'design-system';
import { Box } from 'design-system/primitives';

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
