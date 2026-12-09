import { type DetailEntry, DetailList, RelativeTime } from 'design-system';
import { HStack, Text } from 'design-system/primitives';
import { getTriggerLabel } from 'domains/run/status';
import { formatTokens, getTokenTotal } from 'domains/run/tokens';
import type { RunRecord } from 'domains/run/types';
import { formatShort } from 'utils/date-time';
import { RunDuration } from '../run-duration';

function formatOptionalTime(iso: string | null) {
  return iso ? (
    <HStack as="span" isNumeric isWrapping className="gap-x-2">
      <Text>{formatShort(iso)}</Text>
      <Text tone="muted">
        <RelativeTime iso={iso} />
      </Text>
    </HStack>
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
