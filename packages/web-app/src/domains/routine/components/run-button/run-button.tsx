import type { ComponentProps } from 'react';
import { Play } from 'lucide-react';
import { Button, Icon } from 'design-system';

interface RunButtonProps extends ComponentProps<typeof Button> {
  label: string;
  isRunning: boolean;
  isPending: boolean;
}

export function RunButton({ label, isRunning, isPending, children, ...props }: RunButtonProps) {
  return (
    <Button
      size="small"
      isPending={isPending}
      pendingLabel={
        <>
          Starting…
          {children}
        </>
      }
      {...props}
    >
      <Icon icon={Play} size="sm" isFilled nudge="right" isPending={isRunning} />
      {isRunning ? 'Running' : label}
      {children}
    </Button>
  );
}
