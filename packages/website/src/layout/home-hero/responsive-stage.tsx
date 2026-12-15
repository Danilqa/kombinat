import type { ReactNode } from 'react';
import { Box } from 'design-system/primitives';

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
