import * as React from 'react';
import { Loader } from 'lucide-react';
import type { VariantProps } from 'tailwind-variants';
import { Icon } from '../icon';
import { cn, tv } from '../utils';
import { Slot } from 'radix-ui';

// aria-disabled buttons keep focus, so they dim their colours instead of the whole element: element
// opacity would dim the focus ring too.
const buttonVariants = tv({
  base: "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-sans font-medium whitespace-nowrap transition-[color,background-color,border-color,scale] duration-sm disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed interactive:not-aria-[haspopup]:active:scale-[0.97] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-']):not([class*='icon-'])]:icon-sm",
  variants: {
    variant: {
      primary:
        'bg-fg text-page aria-disabled:bg-fg/40 aria-pressed:bg-fg/80 interactive:hover:bg-fg/90 interactive:active:bg-fg/80',
      secondary:
        'border border-line bg-raised text-fg aria-disabled:text-fg/40 aria-[pressed=false]:text-fg-muted interactive:hover:bg-overlay',
      tertiary:
        'text-fg-secondary aria-disabled:text-fg-secondary/40 interactive:hover:bg-hover interactive:hover:text-fg interactive:active:bg-pressed',
      soft: 'rounded-lg bg-raised text-fg-secondary aria-disabled:text-fg-secondary/40 data-[state=open]:bg-overlay data-[state=open]:text-fg interactive:hover:bg-overlay interactive:hover:text-fg',
    },
    size: {
      small: 'h-7 gap-1.5 px-3 text-body-sm',
      medium: 'h-8 gap-1.5 px-4 text-body max-sm:h-10 max-sm:px-5',
      large: 'h-10 gap-2 px-5 text-body max-sm:h-11 max-sm:px-6',
      nav: 'h-7 gap-1.5 px-3 text-nav-sm',
      'icon-small': 'size-7',
      'icon-medium': 'size-8',
    },
    phoneSize: {
      same: '',
      small: 'max-sm:h-7',
      medium: 'max-sm:h-8',
      large: 'max-sm:h-9',
      field: 'max-sm:h-11',
    },
    isIconOnPhone: {
      true: 'max-sm:px-0',
      false: '',
    },
    tapArea: {
      none: '',
      around: 'tap-area',
      vertical: 'tap-area max-sm:after:inset-x-0',
    },
    segment: {
      alone: '',
      first: 'rounded-r-none pr-2.5 interactive:active:scale-100',
      last: 'rounded-l-none pr-2 pl-1.5 interactive:active:scale-100',
    },
    isActive: {
      true: '',
      false: '',
    },
    isGlass: {
      true: '',
      false: '',
    },
    isTextFixed: {
      true: 'text-nav',
      false: '',
    },
  },
  compoundVariants: [
    {
      variant: 'tertiary',
      isActive: true,
      class:
        'bg-overlay text-fg forced-colors:underline forced-colors:underline-offset-4 interactive:hover:bg-overlay interactive:active:bg-overlay',
    },
    {
      variant: 'secondary',
      isGlass: true,
      class: 'border-line-strong bg-fg/6 backdrop-blur-md interactive:hover:bg-fg/12',
    },
    { variant: 'primary', segment: 'last', class: 'border-l border-page/25' },
    { variant: 'secondary', segment: 'last', class: '-ml-px' },
    { size: ['icon-small', 'icon-medium'], phoneSize: 'small', class: 'max-sm:w-7' },
    { size: ['icon-small', 'icon-medium'], phoneSize: 'medium', class: 'max-sm:w-8' },
    { size: ['icon-small', 'icon-medium'], phoneSize: 'large', class: 'max-sm:w-9' },
    { isIconOnPhone: true, phoneSize: 'small', class: 'max-sm:w-7' },
    { isIconOnPhone: true, phoneSize: 'medium', class: 'max-sm:w-8' },
    { isIconOnPhone: true, phoneSize: 'large', class: 'max-sm:w-9' },
    { isIconOnPhone: true, phoneSize: 'same', size: ['small', 'nav'], class: 'max-sm:w-7' },
    { isIconOnPhone: true, phoneSize: 'same', size: 'medium', class: 'max-sm:w-10' },
  ],
  defaultVariants: {
    variant: 'primary',
    size: 'medium',
    phoneSize: 'same',
    isIconOnPhone: false,
    tapArea: 'none',
    segment: 'alone',
    isActive: false,
    isGlass: false,
    isTextFixed: false,
  },
});

interface ButtonProps extends React.ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  isPending?: boolean;
  pendingLabel?: React.ReactNode;
  isSpinnerOnly?: boolean;
}

interface ButtonLabelsProps {
  labels: React.ReactNode[];
  shown: number;
  className?: string;
}

// The labels a control can show, such as the picks of a filter or a pending state, share one cell
// and only the shown one is seen, so the control keeps the width of the widest and its neighbours
// stay still.
// A label starts at the leading edge, so the spare room goes after it, and one too long for its
// control ends in an ellipsis, cut only sideways, so a cap-trimmed line keeps its descenders.
function ButtonLabels({ labels, shown, className }: ButtonLabelsProps) {
  return (
    <span className="grid min-w-0 gap-[inherit]">
      {labels.map((label, index) => (
        <span
          key={index}
          className={cn(
            'col-start-1 row-start-1 min-w-0 overflow-x-clip text-start text-ellipsis whitespace-nowrap',
            index !== shown && 'invisible',
            className,
          )}
        >
          {label}
        </span>
      ))}
    </span>
  );
}

function Button({
  className,
  variant = 'primary',
  size = 'medium',
  phoneSize = 'same',
  isIconOnPhone = false,
  tapArea = 'none',
  segment = 'alone',
  isActive = false,
  isGlass = false,
  isTextFixed = false,
  asChild = false,
  isPending,
  pendingLabel,
  isSpinnerOnly = false,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-active={isActive || undefined}
      className={cn(
        buttonVariants({
          variant,
          size,
          phoneSize,
          isIconOnPhone,
          tapArea,
          segment,
          isActive,
          isGlass,
          isTextFixed,
          className,
        }),
      )}
      {...props}
    >
      {isPending === undefined ? (
        children
      ) : (
        <ButtonLabels
          labels={[
            children,
            <>
              <Icon icon={Loader} size="sm" spin={isPending ? 'regular' : 'none'} />
              {isSpinnerOnly ? (
                <span className="sr-only">{pendingLabel ?? children}</span>
              ) : (
                (pendingLabel ?? children)
              )}
            </>,
          ]}
          shown={isPending ? 1 : 0}
          className="inline-flex items-center justify-center gap-[inherit]"
        />
      )}
    </Comp>
  );
}

interface ButtonGroupProps extends React.ComponentProps<'div'> {}

function ButtonGroup({ className, ...props }: ButtonGroupProps) {
  return <div data-slot="button-group" className={cn('flex', className)} {...props} />;
}

export { Button, ButtonGroup, ButtonLabels };
