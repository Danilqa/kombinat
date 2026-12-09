import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../utils';
import { Slot } from 'radix-ui';

const badgeVariants = cva(
  'inline-flex h-[calc(1lh+(--spacing(1.5)))] w-max shrink-0 items-center justify-center gap-1.5 overflow-hidden font-medium whitespace-nowrap tabular-nums [&>svg]:pointer-events-none [&>svg]:icon-xs',
  {
    variants: {
      variant: {
        positive: 'bg-positive-soft text-positive',
        neutral: 'bg-neutral-soft text-fg-secondary',
        info: 'bg-info-soft text-info',
        warning: 'bg-warning-soft text-warning',
        negative: 'bg-negative-soft text-negative',
        ghost: 'bg-transparent text-fg-muted inset-ring inset-ring-line-strong',
      },
      size: {
        medium: 'rounded-md px-2 text-body-sm',
        small: 'rounded-sm px-1.5 text-caption',
      },
    },
    defaultVariants: {
      variant: 'neutral',
      size: 'medium',
    },
  },
);

interface BadgeProps extends React.ComponentProps<'span'>, VariantProps<typeof badgeVariants> {
  asChild?: boolean;
}

function Badge({
  className,
  variant = 'neutral',
  size = 'medium',
  asChild = false,
  ...props
}: BadgeProps) {
  const Comp = asChild ? Slot.Root : 'span';

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  );
}

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>['variant']>;

export { Badge, badgeVariants, type BadgeVariant };
