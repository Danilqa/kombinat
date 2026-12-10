import { useRef, type RefObject } from 'react';
import { X } from 'lucide-react';
import { Button, RelativeTime, Table } from 'design-system';
import { Box, Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { OneTimeRun } from 'domains/scheduler/types';
import { formatDayTime } from 'utils/date-time';
import { useCancelOneTimeRun } from '../../queries';

interface OneTimeRunsTableProps {
  routine: RoutineName;
  oneTimeRuns: OneTimeRun[];
  runNowRef: RefObject<HTMLButtonElement | null>;
}

export function OneTimeRunsTable({ routine, oneTimeRuns, runNowRef }: OneTimeRunsTableProps) {
  const cancelButtons = useRef(new Map<string, HTMLButtonElement>());
  // The cancelled row unmounts, so the focus moves on before it would drop to the page.
  const cancel = useCancelOneTimeRun(routine, at => {
    if (document.activeElement !== cancelButtons.current.get(at)) return;
    const index = oneTimeRuns.findIndex(run => run.at === at);
    const rest = oneTimeRuns.filter(run => run.at !== at);
    const next = rest[Math.min(index, rest.length - 1)];
    (next === undefined ? runNowRef.current : cancelButtons.current.get(next.at))?.focus();
  });
  return (
    <>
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
          {oneTimeRuns.map(({ at }) => {
            const time = formatDayTime(at);
            const isCancelling = cancel.isPending && cancel.variables === at;
            return (
              <Table.Row key={at}>
                <Table.Cell>
                  <RelativeTime iso={at} isFocusable />
                </Table.Cell>
                <Table.Cell tone="secondary" className="w-full">
                  {time}
                </Table.Cell>
                <Table.Cell align="end">
                  <Button
                    ref={button => {
                      if (button !== null) cancelButtons.current.set(at, button);
                      return () => {
                        cancelButtons.current.delete(at);
                      };
                    }}
                    variant="tertiary"
                    size="small"
                    phoneSize="large"
                    aria-disabled={isCancelling || undefined}
                    onClick={() => {
                      if (!isCancelling) cancel.mutate(at);
                    }}
                  >
                    <X aria-hidden="true" />
                    Cancel
                    <Text className="sr-only"> the run at {time}</Text>
                  </Button>
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table.Body>
      </Table.Root>
      {cancel.error && (
        <Box
          role="alert"
          as="p"
          borderSide="top"
          border="default"
          variant="body-sm"
          tone="negative"
          className="px-4 py-2.5"
        >
          {cancel.error.message}
        </Box>
      )}
    </>
  );
}
