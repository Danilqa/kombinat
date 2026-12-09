import { Ban, Check, Clock, Hourglass, Loader, RotateCcw, X } from 'lucide-react';
import { P, match } from 'ts-pattern';
import { cn, type IconTone, type StatusDotTone } from 'design-system';
import type { BoxVariantProps } from 'design-system/primitives';
import type { CalendarEntry } from 'domains/calendar/types';
import type { RunStatus } from 'domains/run/types';
import { getRunStatusTone } from '@web-app/domains/run/components';

export type BlockVariant = 'planned' | 'plannedDefault' | RunStatus;

interface BlockLook extends Pick<
  BoxVariantProps,
  | 'surface'
  | 'shadow'
  | 'border'
  | 'borderSide'
  | 'isDashed'
  | 'hoverBorder'
  | 'hoverEffect'
  | 'focusShadow'
> {}

interface BlockStyle {
  look: BlockLook;
  className: string;
  icon: BlockIcon | null;
  isIconSpinning?: boolean;
}

interface BlockIcon {
  component: typeof Check;
  tone: IconTone;
}

// Opaque tints, so the current-time line passes behind a block instead of through its text.
const toneSurfaces: Record<StatusDotTone, BlockLook> = {
  positive: { surface: 'positive-tint', shadow: 'stripe-positive' },
  negative: { surface: 'negative-tint', shadow: 'stripe-negative' },
  warning: { surface: 'warning-tint', shadow: 'stripe-warning' },
  info: { surface: 'info-tint', shadow: 'stripe-info' },
  ghost: { surface: 'neutral-tint', shadow: 'stripe-neutral' },
};

const toneIconTones: Record<StatusDotTone, IconTone> = {
  positive: 'positive',
  negative: 'negative',
  warning: 'warning',
  info: 'info',
  ghost: 'muted',
};

// The icon repeats the outcome that the tint shows, so it does not depend on colour alone.
const statusIcons: Record<RunStatus, typeof Check> = {
  succeeded: Check,
  failed: X,
  timed_out: Clock,
  aborted: Ban,
  running: Loader,
  waiting: Hourglass,
  retrying: RotateCcw,
};

const TINTED_BLOCK_CLASS_NAME = 'pl-tinted-block';

export function getBlockSurface(variant: BlockVariant): BlockLook {
  return match(variant)
    .with('planned', (): BlockLook => ({ borderSide: 'all', border: 'strong', surface: 'raised' }))
    .with('plannedDefault', (): BlockLook => ({
      borderSide: 'all',
      border: 'strong',
      isDashed: true,
      surface: 'raised',
    }))
    .with(P.string, status => toneSurfaces[getRunStatusTone(status)])
    .exhaustive();
}

function getBlockIcon(status: RunStatus): BlockIcon {
  return {
    component: statusIcons[status],
    tone: toneIconTones[getRunStatusTone(status)],
  };
}

export function getBlockStyle(variant: BlockVariant): BlockStyle {
  const surface = getBlockSurface(variant);
  return match(variant)
    .with('planned', 'plannedDefault', (): BlockStyle => ({
      look: { ...surface, hoverBorder: 'fg-faint' },
      className: '',
      icon: null,
    }))
    .with('running', (status): BlockStyle => ({
      look: { ...surface, hoverEffect: 'brighten', focusShadow: 'focus' },
      className: cn(TINTED_BLOCK_CLASS_NAME, 'animate-soft-pulse'),
      icon: getBlockIcon(status),
      isIconSpinning: true,
    }))
    .with(P.string, (status): BlockStyle => ({
      look: { ...surface, hoverEffect: 'brighten', focusShadow: 'focus' },
      className: TINTED_BLOCK_CLASS_NAME,
      icon: getBlockIcon(status),
    }))
    .exhaustive();
}

export function getBlockVariant(entry: CalendarEntry): BlockVariant {
  return match(entry)
    .with({ kind: 'planned', estimated: true }, () => 'planned' as const)
    .with({ kind: 'planned', estimated: false }, () => 'plannedDefault' as const)
    .with({ kind: 'run' }, run => run.status)
    .exhaustive();
}
