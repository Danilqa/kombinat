import { match } from 'ts-pattern';

import type { StatusDotTone } from 'design-system';
import type { RunStatus } from 'domains/run/types';

export function getRunStatusTone(status: RunStatus): StatusDotTone {
  return match(status)
    .with('running', () => 'warning' as const)
    .with('waiting', 'retrying', () => 'info' as const)
    .with('succeeded', () => 'positive' as const)
    .with('failed', 'timed_out', () => 'negative' as const)
    .with('aborted', () => 'ghost' as const)
    .exhaustive();
}
