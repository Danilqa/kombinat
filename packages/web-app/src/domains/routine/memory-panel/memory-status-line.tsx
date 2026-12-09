import { Link } from 'react-router';
import { RelativeTime } from 'design-system';
import { Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { RoutineMemory } from 'domains/routine/types';
import { getMemoryAuthorLabel, getMemoryChangeVerb } from 'domains/routine/memory';
import type { RunId } from 'domains/run/ids';
import { getRunPath } from '@web-app/paths';

interface MemoryChangeLineProps {
  routine: RoutineName;
  memory: RoutineMemory;
  lastRunId: RunId | null;
}

function MemoryChangeLine({ routine, memory, lastRunId }: MemoryChangeLineProps) {
  const { change } = memory;
  if (change === null) return null;
  const author = getMemoryAuthorLabel(change, lastRunId);
  const hasCounts = change.added !== null && change.removed !== null && memory.text !== '';
  return (
    <Text className="min-w-0">
      {getMemoryChangeVerb(memory)} by{' '}
      {change.runId === null ? (
        <Text tone="secondary">{author}</Text>
      ) : (
        <Text asChild hasHoverUnderline tone="secondary" hoverTone="fg">
          <Link to={getRunPath(routine, change.runId)}>{author}</Link>
        </Text>
      )}{' '}
      <RelativeTime iso={change.at} isFocusable />
      {hasCounts && (
        <Text isNumeric>
          {' · '}
          <Text tone="positive">+{change.added}</Text>{' '}
          <Text tone="negative">−{change.removed}</Text> lines
        </Text>
      )}
    </Text>
  );
}

interface MemoryStatusLineProps extends MemoryChangeLineProps {
  error: Error | null;
}

export function MemoryStatusLine({ error, ...props }: MemoryStatusLineProps) {
  if (error) {
    return (
      <Text role="alert" tone="negative" className="min-w-0 wrap-break-word">
        {error.message}
      </Text>
    );
  }
  return <MemoryChangeLine {...props} />;
}
