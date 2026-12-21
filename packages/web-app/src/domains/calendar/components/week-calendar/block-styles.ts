import { Ban, Check, Clock, Hourglass, Loader, RotateCcw, X } from 'lucide-react';
import { P, isMatching, match } from 'ts-pattern';
import type { CascadeTone, IconTone, StatusDotTone } from 'design-system';
import type { BoxVariantProps } from 'design-system/primitives';
import type { CalendarEntry } from 'domains/calendar/types';
import type { RunStatus } from 'domains/run/types';
import { getRunStatusTone } from '@web-app/domains/run/components';

export type BlockVariant = 'planned' | 'plannedDefault' | RunStatus;

interface BlockLook extends Pick<
  BoxVariantProps,
  'surface' | 'shadow' | 'border' | 'borderSide' | 'isDashed'
> {}

interface BlockStyle {
  tone: CascadeTone;
  icon: BlockIcon | null;
  isPulsing: boolean;
}

interface BlockIcon {
  component: typeof Check;
  tone: IconTone;
}

const toneSurfaces: Record<StatusDotTone, BlockLook> = {
  positive: { surface: 'positive-tint', shadow: 'stripe-positive' },
  negative: { surface: 'negative-tint', shadow: 'stripe-negative' },
  warning: { surface: 'warning-tint', shadow: 'stripe-warning' },
  info: { surface: 'info-tint', shadow: 'stripe-info' },
  ghost: { surface: 'neutral-tint', shadow: 'stripe-neutral' },
};

const toneCascadeTones: Record<StatusDotTone, CascadeTone> = {
  positive: 'positive',
  negative: 'negative',
  warning: 'warning',
  info: 'info',
  ghost: 'neutral',
};

const toneIconTones: Record<StatusDotTone, IconTone> = {
  positive: 'positive',
  negative: 'negative',
  warning: 'warning',
  info: 'info',
  ghost: 'muted',
};

const statusIcons: Record<RunStatus, typeof Check> = {
  succeeded: Check,
  failed: X,
  timed_out: Clock,
  aborted: Ban,
  running: Loader,
  waiting: Hourglass,
  retrying: RotateCcw,
};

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
  return match(variant)
    .with('planned', (): BlockStyle => ({ tone: 'outlined', icon: null, isPulsing: false }))
    .with('plannedDefault', (): BlockStyle => ({ tone: 'dashed', icon: null, isPulsing: false }))
    .with(P.string, (status): BlockStyle => ({
      tone: toneCascadeTones[getRunStatusTone(status)],
      icon: getBlockIcon(status),
      isPulsing: isMatching('running', status),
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
