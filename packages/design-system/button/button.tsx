import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../utils';
import { Slot } from 'radix-ui';

// aria-disabled buttons keep focus, so they dim their colours instead of the whole element: element
// opacity would dim the focus ring too.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-sans font-medium whitespace-nowrap transition-[color,background-color,border-color,scale] duration-sm disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed interactive:active:scale-[0.97] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-']):not([class*='icon-'])]:icon-sm",
  {
    variants: {
      variant: {
        primary:
          'bg-fg text-page aria-disabled:bg-fg/40 aria-pressed:bg-fg/80 interactive:hover:bg-fg/90 interactive:active:bg-fg/80',
        secondary:
          'border border-line bg-raised text-fg aria-disabled:text-fg/40 interactive:hover:bg-overlay',
        tertiary:
          'text-fg-secondary aria-disabled:text-fg-secondary/40 interactive:hover:bg-hover interactive:hover:text-fg interactive:active:bg-pressed',
      },
      size: {
        small: 'h-7 gap-1.5 px-3 text-body-sm',
        medium: 'h-8 gap-1.5 px-4 text-body',
        'icon-small': 'size-7',
      },
      isActive: {
        true: '',
        false: '',
      },
      isGlass: {
        true: '',
        false: '',
      },
    },
    compoundVariants: [
      {
        variant: 'tertiary',
        isActive: true,
        className:
          'bg-overlay text-fg forced-colors:underline forced-colors:underline-offset-4 interactive:hover:bg-overlay interactive:active:bg-overlay',
      },
      {
        variant: 'secondary',
        isGlass: true,
        className: 'border-line-strong bg-fg/6 backdrop-blur-md interactive:hover:bg-fg/12',
      },
    ],
    defaultVariants: {
      variant: 'primary',
      size: 'medium',
      isActive: false,
      isGlass: false,
    },
  },
);

interface ButtonProps extends React.ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

function Button({
  className,
  variant = 'primary',
  size = 'medium',
  isActive = false,
  isGlass = false,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-active={isActive || undefined}
      className={cn(buttonVariants({ variant, size, isActive, isGlass, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
