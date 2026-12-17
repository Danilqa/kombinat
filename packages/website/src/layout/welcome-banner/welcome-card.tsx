import type { ReactNode } from 'react';
import { cn } from 'design-system';
import { Box, Grid, VStack, Text } from 'design-system/primitives';
import { WelcomeBackdrop, type WelcomeBackdropKind } from './welcome-backdrop';

const PLAY_WHILE_ACTIVE_CLASS = 'paused group-data-active/slide:running';

interface WelcomeCardProps {
  backdrop: WelcomeBackdropKind;
  title: string;
  children: ReactNode;
  details?: ReactNode;
  aside?: ReactNode;
}

export function WelcomeCard({ backdrop, title, children, details, aside }: WelcomeCardProps) {
  return (
    <Box className="@container relative h-full overflow-hidden rounded-2xl border border-line bg-showcase shadow-highlight">
      <WelcomeBackdrop kind={backdrop} />
      <Grid
        gap="6"
        className={cn(
          'relative h-full grid-cols-1 p-5 sm:p-8 @4xl:gap-10',
          aside && '@4xl:grid-cols-[minmax(0,1fr)_minmax(0,400px)] @4xl:items-center',
        )}
      >
        <VStack align="start" gap="4">
          <Text
            as="h2"
            className={cn(
              'animate-title-flow bg-brand-flow bg-size-[200%_100%] bg-clip-text pb-0.5 text-display text-transparent',
              PLAY_WHILE_ACTIVE_CLASS,
            )}
          >
            {title}
          </Text>
          <Box className="max-w-[56ch] text-body text-fg-secondary [&_strong]:font-medium [&_strong]:text-fg">
            {children}
          </Box>
          {details && <Box className="mt-2 w-full">{details}</Box>}
        </VStack>
        {aside}
      </Grid>
    </Box>
  );
}
