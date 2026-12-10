import { match } from 'ts-pattern';

import { classifyRunOutcome } from '../run/outcome';
import type { RunRecord } from '../run/types';
import { INBOX_GROUPS } from './constants';
import type { InboxGroup, InboxSection } from './types';

export type GroupedRun = Pick<RunRecord, 'status' | 'resultText' | 'blockedActions'>;

export function getInboxGroup(run: GroupedRun): InboxGroup {
  return classifyRunOutcome(run);
}

export function getInboxGroupLabel(group: InboxGroup): string {
  return match(group)
    .with('needs_look', () => 'Needs a look')
    .with('findings', () => 'Has findings')
    .with('quiet', () => 'Nothing to report')
    .exhaustive();
}

export function groupInboxRuns(runs: RunRecord[]): InboxSection[] {
  return INBOX_GROUPS.map(group => ({
    group,
    runs: runs.filter(run => getInboxGroup(run) === group),
  })).filter(section => section.runs.length > 0);
}
