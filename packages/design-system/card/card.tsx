import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../utils';

const cardVariants = cva(
  'flex flex-col overflow-hidden rounded-xl border border-line bg-surface text-fg',
  {
    variants: {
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
    defaultVariants: { padding: 'none', hasFocusBorder: false },
  },
);

interface CardProps extends React.ComponentProps<'div'>, VariantProps<typeof cardVariants> {}

function Card({ className, padding = 'none', hasFocusBorder = false, ...props }: CardProps) {
  return (
    <div
      data-slot="card"
      className={cn(cardVariants({ padding, hasFocusBorder }), className)}
      {...props}
    />
  );
}

export { Card as Root };
