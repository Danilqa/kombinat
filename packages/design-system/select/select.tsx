import type { ComponentProps } from 'react';
import { ChevronDown } from 'lucide-react';
import { Icon } from '../icon';
import { FIELD_CLASS_NAME } from '../field';
import { cn } from '../utils';

interface SelectProps extends ComponentProps<'select'> {
  isMono?: boolean;
}

export function Select({ isMono = false, className, ...props }: SelectProps) {
  return (
    <div data-slot="select" className={cn('relative', className)}>
      <select
        className={cn(FIELD_CLASS_NAME, 'appearance-none pr-8', isMono && 'font-mono')}
        {...props}
      />
      <Icon
        icon={ChevronDown}
        size="sm"
        tone="muted"
        className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2"
      />
    </div>
  );
}
