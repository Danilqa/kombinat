import type { ComponentProps } from 'react';
import { Button } from '../button';
import { SlidingPill } from '../sliding-pill';
import { cn } from '../utils';

interface SegmentedControlProps extends ComponentProps<'div'> {}

function SegmentedControl({ className, children, ...props }: SegmentedControlProps) {
  return (
    <div
      role="group"
      data-slot="segmented-control"
      className={cn('relative flex items-center gap-1', className)}
      {...props}
    >
      <SlidingPill activeSelector="[data-active]" />
      {children}
    </div>
  );
}

interface SegmentedControlItemProps extends Omit<ComponentProps<'button'>, 'aria-pressed'> {
  isSelected: boolean;
}

function SegmentedControlItem({ isSelected, className, ...props }: SegmentedControlItemProps) {
  return (
    <Button
      variant="tertiary"
      size="nav"
      data-active={isSelected || undefined}
      aria-pressed={isSelected}
      className={cn(
        'relative forced-colors:underline-offset-4',
        isSelected &&
          'text-fg forced-colors:underline interactive:hover:bg-transparent interactive:active:bg-transparent',
        className,
      )}
      {...props}
    />
  );
}

export { SegmentedControl as Root, SegmentedControlItem as Item };
