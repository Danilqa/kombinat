import type { Ref } from 'react';
import { X } from 'lucide-react';
import { Button, RelativeTime, Table, Icon } from 'design-system';
import { Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import { formatDayTime } from 'utils/date-time';
import { useTransitionMutation } from '@web-app/hooks';
import { useCancelOneTimeRun } from '../../queries';

interface OneTimeRunRowProps {
  routine: RoutineName;
  at: string;
  cancelButtonRef: Ref<HTMLButtonElement>;
  onCancelled: (at: string) => void;
}

export function OneTimeRunRow({ routine, at, cancelButtonRef, onCancelled }: OneTimeRunRowProps) {
  const cancel = useTransitionMutation(useCancelOneTimeRun(routine, onCancelled));
  const time = formatDayTime(at);
  return (
    <Table.Row>
      <Table.Cell>
        <RelativeTime iso={at} isFocusable />
      </Table.Cell>
      <Table.Cell tone="secondary" className="w-full">
        {time}
        {cancel.error && (
          <Text as="p" role="alert" variant="body-sm" tone="negative" className="whitespace-normal">
            {cancel.error.message}
          </Text>
        )}
      </Table.Cell>
      <Table.Cell align="end">
        <Button
          ref={cancelButtonRef}
          variant="tertiary"
          size="small"
          phoneSize="large"
          aria-disabled={cancel.isPending || undefined}
          onClick={() => cancel.mutate(at)}
        >
          <Icon icon={X} size="sm" />
          Cancel
          <Text className="sr-only"> the run at {time}</Text>
        </Button>
      </Table.Cell>
    </Table.Row>
  );
}
