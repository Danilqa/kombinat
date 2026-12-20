import type { ComponentProps } from 'react';
import { Play } from 'lucide-react';
import { Button, Icon, cn } from 'design-system';
import { Grid, HStack } from 'design-system/primitives';

interface RunButtonProps extends ComponentProps<typeof Button> {
  label: string;
  isRunning: boolean;
  isPending: boolean;
}

export function RunButton({ label, isRunning, isPending, children, ...props }: RunButtonProps) {
  // Both labels share one cell, so the button keeps its width when the routine starts running.
  return (
    <Button size="small" {...props}>
      <Grid as="span" className="justify-items-center">
        {[label, 'Running'].map(shown => (
          <HStack
            key={shown}
            as="span"
            align="center"
            gap="1.5"
            className={cn(
              'col-start-1 row-start-1',
              (shown === 'Running') !== isRunning && 'invisible',
            )}
          >
            <Icon icon={Play} size="sm" isFilled nudge="right" isPending={isPending || isRunning} />
            {shown}
          </HStack>
        ))}
      </Grid>
      {children}
    </Button>
  );
}
