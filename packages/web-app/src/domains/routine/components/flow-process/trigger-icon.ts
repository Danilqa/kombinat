import { CalendarClock, Hand, Link2, RefreshCw, Webhook } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { match } from 'ts-pattern';
import type { RunTrigger } from 'domains/run/types';

export function getTriggerIcon(trigger: RunTrigger): LucideIcon {
  return match(trigger)
    .with('schedule', 'catch_up', () => CalendarClock)
    .with('webhook', () => Webhook)
    .with('poll', () => RefreshCw)
    .with('manual', () => Hand)
    .with('chain', () => Link2)
    .exhaustive();
}
