import { textVariants } from '../text/text-variants';
import type { VariantProps } from 'tailwind-variants';
import { tv } from '../../utils';

export const boxVariants = tv({
  extend: textVariants,
  variants: {
    surface: {
      page: 'bg-page',
      surface: 'bg-surface',
      raised: 'bg-raised',
      overlay: 'bg-overlay',
      hover: 'bg-hover',
      glass: 'bg-glass',
      transparent: 'bg-transparent',
      fg: 'bg-fg',
      'fg-secondary': 'bg-fg-secondary',
      'fg-muted': 'bg-fg-muted',
      'fg-faint': 'bg-fg-faint',
      line: 'bg-line',
      'line-strong': 'bg-line-strong',
      negative: 'bg-negative',
      warning: 'bg-warning',
      'negative-soft': 'bg-negative-soft',
      'warning-soft': 'bg-warning-soft',
      'positive-tint': 'bg-positive-tint',
      'negative-tint': 'bg-negative-tint',
      'warning-tint': 'bg-warning-tint',
      'info-tint': 'bg-info-tint',
      'neutral-tint': 'bg-neutral-tint',
      'fade-up': 'bg-linear-to-t from-page from-70% to-transparent',
      'line-fade': 'bg-linear-to-r from-transparent via-line-strong to-transparent',
      frosted:
        'bg-page after:absolute after:inset-x-0 after:bottom-0 after:z-behind after:h-6 after:bg-linear-to-b after:to-page supports-backdrop-filter:bg-glass supports-backdrop-filter:backdrop-blur-xl supports-backdrop-filter:backdrop-saturate-150',
    },
    hoverSurface: {
      hover: 'hover:bg-hover',
      raised: 'hover:bg-raised',
    },
    focusSurface: {
      hover: 'focus-visible:bg-hover',
    },
    groupHoverSurface: {
      'fg-muted': 'group-hover:bg-fg-muted',
    },
    border: {
      default: 'border-line',
      faint: 'border-line-faint',
      strong: 'border-line-strong',
      transparent: 'border-transparent',
      'info-line': 'border-info-line',
    },
    borderSide: {
      all: 'border',
      top: 'border-t',
      bottom: 'border-b',
      left: 'border-l',
      x: 'border-x',
      y: 'border-y',
      'x-top': 'border-x border-t',
      'x-bottom': 'border-x border-b',
    },
    isDashed: {
      true: 'border-dashed',
      false: '',
    },
    hoverBorder: {
      strong: 'hover:border-line-strong',
      'fg-faint': 'hover:border-fg-faint',
    },
    focusBorder: {
      strong: 'focus-visible:border-line-strong',
    },
    focusWithinBorder: {
      strong: 'focus-within:border-line-strong',
    },
    divider: {
      default: 'divide-y divide-line',
      faint: 'divide-y divide-line-faint',
    },
    radius: {
      xs: 'rounded-xs',
      sm: 'rounded-sm',
      md: 'rounded-md',
      lg: 'rounded-lg',
      xl: 'rounded-xl',
      '2xl': 'rounded-2xl',
      full: 'rounded-full',
      'top-xl': 'rounded-t-xl',
      'bottom-xl': 'rounded-b-xl',
      bubble: 'rounded-2xl rounded-br-md',
    },
    shadow: {
      popover: 'shadow-popover',
      highlight: 'shadow-highlight',
      'outline-negative': 'shadow-outline-negative',
      'stripe-positive': 'shadow-stripe-positive',
      'stripe-negative': 'shadow-stripe-negative',
      'stripe-warning': 'shadow-stripe-warning',
      'stripe-info': 'shadow-stripe-info',
      'stripe-neutral': 'shadow-stripe-neutral',
    },
    focusShadow: {
      focus: 'focus-visible:shadow-focus',
    },
    focusRing: {
      hidden: 'outline-none focus-visible:shadow-none',
      'no-outline': 'outline-none',
    },
    hasInnerFocusRing: {
      true: 'has-focus-visible:ring-2 has-focus-visible:ring-line-strong',
      false: '',
    },
    hoverEffect: {
      brighten: 'hover:brightness-125',
    },
  },
});

export type BoxVariantProps = VariantProps<typeof boxVariants>;
