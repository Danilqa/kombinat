import { Link } from 'react-router';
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

export interface RunDetailLink {
  label: string;
  text: string;
  to: string;
}

function toLinkEntry({ label, text, to }: RunDetailLink): DetailEntry {
  return {
    label,
    value: (
      <Text asChild hasHoverUnderline>
        <Link to={to}>{text}</Link>
      </Text>
    ),
    isMono: true,
    span: 'wide',
  };
}

function getSummaryEntries(run: RunRecord, links: RunDetailLink[]): DetailEntry[] {
  return [
    { label: 'Trigger', value: getTriggerLabel(run.trigger) },
    ...links.map(toLinkEntry),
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
  links?: RunDetailLink[];
}

export function RunDetailList({ run, links = [] }: RunDetailListProps) {
  return <DetailList entries={getSummaryEntries(run, links)} />;
}
