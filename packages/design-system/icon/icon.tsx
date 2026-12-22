import { Loader, type LucideIcon } from 'lucide-react';
import { tv } from '../utils';

type IconSize = '2xs' | 'xs' | 'sm' | 'md' | 'lg';

export type IconTone =
  'current' | 'fg' | 'secondary' | 'muted' | 'faint' | 'positive' | 'negative' | 'warning' | 'info';

type IconWeight = 'regular' | 'bold';

type IconSpin = 'none' | 'regular' | 'slow';

type IconStateTone = 'fg' | 'muted';

type IconNudge = 'none' | 'left' | 'right';

const iconVariants = tv({
  variants: {
    size: {
      '2xs': 'icon-2xs',
      xs: 'icon-xs',
      sm: 'icon-sm',
      md: 'icon-md',
      lg: 'icon-lg',
    },
    tone: {
      current: '',
      fg: 'text-fg',
      secondary: 'text-fg-secondary',
      muted: 'text-fg-muted',
      faint: 'text-fg-faint',
      positive: 'text-positive',
      negative: 'text-negative',
      warning: 'text-warning',
      info: 'text-info',
    },
    hoverTone: {
      fg: 'group-hover:text-fg',
      muted: 'group-hover:text-fg-muted',
    },
    openTone: {
      fg: 'group-data-[state=open]:text-fg',
      muted: 'group-data-[state=open]:text-fg-muted',
    },
    isLineAligned: {
      true: 'icon-lh',
      false: '',
    },
    spin: {
      none: '',
      regular: 'spin-in-place',
      slow: 'spin-in-place [--spin-duration:2s]',
    },
    isFilled: {
      true: 'fill-current',
      false: '',
    },
    nudge: {
      none: '',
      left: 'transition-transform duration-md ease-out-quint group-hover/button:-translate-x-0.5',
      right: 'transition-transform duration-md ease-out-quint group-hover/button:translate-x-0.5',
    },
  },
  defaultVariants: {
    tone: 'current',
    isLineAligned: false,
    spin: 'none',
    isFilled: false,
    nudge: 'none',
  },
});

const STROKE_WIDTHS: Record<IconSize, Record<IconWeight, number>> = {
  '2xs': { regular: 3, bold: 3.5 },
  xs: { regular: 2, bold: 2.5 },
  sm: { regular: 2, bold: 2.5 },
  md: { regular: 2, bold: 2.5 },
  lg: { regular: 1.75, bold: 2.25 },
};

interface IconProps {
  icon: LucideIcon;
  size: IconSize;
  tone?: IconTone;
  weight?: IconWeight;
  hoverTone?: IconStateTone;
  openTone?: IconStateTone;
  isLineAligned?: boolean;
  spin?: IconSpin;
  isFilled?: boolean;
  nudge?: IconNudge;
  isPending?: boolean;
  label?: string;
  className?: string;
}

export function Icon({
  icon: Glyph,
  size,
  tone,
  weight = 'regular',
  hoverTone,
  openTone,
  isLineAligned,
  spin,
  isFilled,
  nudge,
  isPending,
  label,
  className,
}: IconProps) {
  const Shown = isPending ? Loader : Glyph;
  return (
    <Shown
      data-slot="icon"
      role={label === undefined ? undefined : 'img'}
      aria-label={label}
      aria-hidden={label === undefined ? true : undefined}
      strokeWidth={STROKE_WIDTHS[size][weight]}
      className={iconVariants({
        size,
        tone,
        hoverTone,
        openTone,
        isLineAligned,
        spin: isPending ? 'regular' : spin,
        isFilled: isFilled && !isPending,
        nudge: isPending ? 'none' : nudge,
        className,
      })}
    />
  );
}
