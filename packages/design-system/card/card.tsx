import * as React from 'react';
import type { VariantProps } from 'tailwind-variants';
import { cn, tv } from '../utils';

const cardVariants = tv({
  base: 'flex flex-col overflow-hidden rounded-xl border border-line text-fg',
  variants: {
    surface: {
      default: 'bg-surface',
      sunken: 'bg-sunken',
    },
    padding: {
      none: '',
      small: 'p-4',
      medium: 'p-5',
      large: 'p-6',
    },
    hasFocusBorder: {
      true: 'transition-colors focus-within:border-line-strong',
      false: '',
    },
  },
  defaultVariants: { surface: 'default', padding: 'none', hasFocusBorder: false },
});

interface CardProps extends React.ComponentProps<'div'>, VariantProps<typeof cardVariants> {}

function Card({
  className,
  surface = 'default',
  padding = 'none',
  hasFocusBorder = false,
  ...props
}: CardProps) {
  return (
    <div
      data-slot="card"
      className={cn(cardVariants({ surface, padding, hasFocusBorder }), className)}
      {...props}
    />
  );
}

export { Card as Root };
