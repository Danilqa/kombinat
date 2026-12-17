import type { ComponentProps } from 'react';
import { Button } from '../button';
import { SlidingPill } from '../sliding-pill';
import { cn, tv } from '../utils';

interface SegmentedControlProps extends ComponentProps<'div'> {}

function SegmentedControl({ className, children, ...props }: SegmentedControlProps) {
  return (
    <div
      role="group"
      data-slot="segmented-control"
      className={cn('relative flex items-center gap-1', className)}
      {...props}
    >
      <SlidingPill activeSelector="[data-active]" shape="square" />
      {children}
    </div>
  );
}

const segmentedControlItemVariants = tv({
  base: 'relative rounded-lg forced-colors:underline-offset-4',
  variants: {
    isSelected: {
      true: 'text-fg forced-colors:underline interactive:hover:bg-transparent interactive:active:bg-transparent',
      false: '',
    },
  },
});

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
      className={segmentedControlItemVariants({ isSelected, className })}
      {...props}
    />
  );
}

export { SegmentedControl as Root, SegmentedControlItem as Item };
