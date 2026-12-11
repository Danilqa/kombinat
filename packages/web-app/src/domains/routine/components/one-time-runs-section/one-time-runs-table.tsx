import { useRef, type RefObject } from 'react';
import { Table } from 'design-system';
import { Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { OneTimeRun } from 'domains/scheduler/types';
import { OneTimeRunRow } from './one-time-run-row';

interface OneTimeRunsTableProps {
  routine: RoutineName;
  oneTimeRuns: OneTimeRun[];
  runNowRef: RefObject<HTMLButtonElement | null>;
}

export function OneTimeRunsTable({ routine, oneTimeRuns, runNowRef }: OneTimeRunsTableProps) {
  const cancelButtons = useRef(new Map<string, HTMLButtonElement>());

  // The cancelled row unmounts, so the focus moves on before it would drop to the page.
  function moveFocusFrom(at: string) {
    if (document.activeElement !== cancelButtons.current.get(at)) return;
    const index = oneTimeRuns.findIndex(run => run.at === at);
    const rest = oneTimeRuns.filter(run => run.at !== at);
    const next = rest[Math.min(index, rest.length - 1)];
    (next === undefined ? runNowRef.current : cancelButtons.current.get(next.at))?.focus();
  }

  return (
    <Table.Root>
      <Table.Header>
        <Table.Row>
          <Table.Head>Starts</Table.Head>
          <Table.Head>At</Table.Head>
          <Table.Head>
            <Text className="sr-only">Actions</Text>
          </Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {oneTimeRuns.map(({ at }) => (
          <OneTimeRunRow
            key={at}
            routine={routine}
            at={at}
            cancelButtonRef={button => {
              if (button !== null) cancelButtons.current.set(at, button);
              return () => {
                cancelButtons.current.delete(at);
              };
            }}
            onCancelled={moveFocusFrom}
          />
        ))}
      </Table.Body>
    </Table.Root>
  );
}
