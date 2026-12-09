import { useState, type ReactNode } from 'react';
import { CircleHelp } from 'lucide-react';
import { Icon } from '../icon';
import { Tooltip } from '../tooltip';
import { cn } from '../utils';

interface HelpTipProps {
  label: string;
  children: ReactNode;
  className?: string;
}

export function HelpTip({ label, children, className }: HelpTipProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Tooltip.Root open={isOpen} onOpenChange={setIsOpen}>
      <Tooltip.Trigger
        aria-label={label}
        onClick={() => setIsOpen(true)}
        onFocus={event => {
          if (!event.currentTarget.matches(':focus-visible')) event.preventDefault();
        }}
        className={cn(
          'tap-area inline-flex cursor-default rounded-full align-[-2px] text-fg-muted transition-colors hover:text-fg data-[state=delayed-open]:text-fg data-[state=instant-open]:text-fg',
          className,
        )}
      >
        <Icon icon={CircleHelp} size="sm" />
      </Tooltip.Trigger>
      <Tooltip.Content className="max-w-64">{children}</Tooltip.Content>
    </Tooltip.Root>
  );
}
