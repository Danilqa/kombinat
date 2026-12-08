import { DetailList, RelativeTime, type DetailEntry } from 'design-system';
import type { RunRecord } from 'domains/run/types';
import { formatTokens, getMetricsLabel, getTokenTotal, getTriggerLabel } from 'domains/run/utils';
import { formatShort } from 'utils/date-time';
import { RunDuration } from '../run-duration';

function formatOptionalTime(iso: string | null) {
  return iso ? (
    <span className="flex flex-wrap gap-x-2 tabular-nums">
      <span>{formatShort(iso)}</span>
      <RelativeTime iso={iso} className="text-fg-muted" />
    </span>
  ) : (
    '-'
  );
}

function getSummaryEntries(run: RunRecord): DetailEntry[] {
  return [
    { label: 'Trigger', value: getTriggerLabel(run.trigger) },
    ...(run.scheduledFor
      ? [{ label: 'Scheduled for', value: formatOptionalTime(run.scheduledFor) }]
      : []),
    { label: 'Started', value: formatOptionalTime(run.startedAt) },
    { label: 'Ended', value: formatOptionalTime(run.endedAt) },
    { label: 'Duration', value: <RunDuration run={run} /> },
    { label: 'Turns', value: run.numTurns ?? '-' },
    {
      label: 'Tokens',
      value: run.tokens === null ? '-' : formatTokens(getTokenTotal(run.tokens)),
    },
    ...(run.metrics === null
      ? []
      : [{ label: 'Metrics', value: getMetricsLabel(run.metrics), span: 'wide' as const }]),
    { label: 'Agent', value: run.agent, isMono: true },
    { label: 'Model', value: run.model ?? '-', isMono: true },
    { label: 'Session', value: run.sessionId ?? '-', isMono: true, span: 'wide' },
    ...(run.resumeCommand === null
      ? []
      : [
          {
            label: 'Resume command',
            value: run.resumeCommand,
            isMono: true,
            span: 'wide' as const,
          },
        ]),
    { label: 'Exit code', value: run.exitCode ?? '-', isMono: true },
    { label: 'PID', value: run.pid ?? '-', isMono: true },
    { label: 'Log', value: run.logFile, isMono: true, span: 'full' },
  ];
}

interface RunDetailListProps {
  run: RunRecord;
}

export function RunDetailList({ run }: RunDetailListProps) {
  return <DetailList entries={getSummaryEntries(run)} />;
}
