import type { LucideIcon } from 'lucide-react';
import { cn } from '../utils';

type IconSize = '2xs' | 'xs' | 'sm' | 'md';

export type IconTone =
  'current' | 'fg' | 'secondary' | 'muted' | 'faint' | 'positive' | 'negative' | 'warning' | 'info';

type IconWeight = 'regular' | 'bold';

type IconSpin = 'none' | 'regular' | 'slow';

type IconStateTone = 'fg' | 'muted';

const sizeClassNames: Record<IconSize, string> = {
  '2xs': 'icon-2xs',
  xs: 'icon-xs',
  sm: 'icon-sm',
  md: 'icon-md',
};

const toneClassNames: Record<IconTone, string> = {
  current: '',
  fg: 'text-fg',
  secondary: 'text-fg-secondary',
  muted: 'text-fg-muted',
  faint: 'text-fg-faint',
  positive: 'text-positive',
  negative: 'text-negative',
  warning: 'text-warning',
  info: 'text-info',
};

const spinClassNames: Record<IconSpin, string> = {
  none: '',
  regular: 'spin-in-place',
  slow: 'spin-in-place [--spin-duration:2s]',
};

const hoverToneClassNames: Record<IconStateTone, string> = {
  fg: 'group-hover:text-fg',
  muted: 'group-hover:text-fg-muted',
};

const openToneClassNames: Record<IconStateTone, string> = {
  fg: 'group-data-[state=open]:text-fg',
  muted: 'group-data-[state=open]:text-fg-muted',
};

// The smallest icons draw thicker lines, so they read as heavy as the others.
const STROKE_WIDTHS: Record<IconSize, Record<IconWeight, number>> = {
  '2xs': { regular: 3, bold: 3.5 },
  xs: { regular: 2, bold: 2.5 },
  sm: { regular: 2, bold: 2.5 },
  md: { regular: 2, bold: 2.5 },
};

interface IconProps {
  icon: LucideIcon;
  // Without a size, the component around the icon sizes it, as Button does.
  size?: IconSize;
  tone?: IconTone;
  weight?: IconWeight;
  // The tones while the nearest `group` is hovered or open.
  hoverTone?: IconStateTone;
  openTone?: IconStateTone;
  isLineAligned?: boolean;
  spin?: IconSpin;
  isFilled?: boolean;
  label?: string;
  className?: string;
}

export function Icon({
  icon: Glyph,
  size,
  tone = 'current',
  weight = 'regular',
  hoverTone,
  openTone,
  isLineAligned = false,
  spin = 'none',
  isFilled = false,
  label,
  className,
}: IconProps) {
  return (
    <Glyph
      data-slot="icon"
      role={label === undefined ? undefined : 'img'}
      aria-label={label}
      aria-hidden={label === undefined ? true : undefined}
      strokeWidth={STROKE_WIDTHS[size ?? 'md'][weight]}
      className={cn(
        size !== undefined && sizeClassNames[size],
        toneClassNames[tone],
        hoverTone !== undefined && hoverToneClassNames[hoverTone],
        openTone !== undefined && openToneClassNames[openTone],
        isLineAligned && 'icon-lh',
        spinClassNames[spin],
        isFilled && 'fill-current',
        className,
      )}
    />
  );
}
