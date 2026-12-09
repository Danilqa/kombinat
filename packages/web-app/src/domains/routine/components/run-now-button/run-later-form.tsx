import { useId, useState, type SubmitEvent } from 'react';

import { Button, Input } from 'design-system';
import { Text, Box, HStack } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import { getTomorrowMorning } from 'domains/scheduler/utils';

function toLocalInputValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getInputError(value: string): string | null {
  const at = new Date(value);
  if (value === '' || Number.isNaN(at.getTime())) return 'Choose a date and time';
  if (at.getTime() <= Date.now()) return 'Choose a time in the future';
  return null;
}

interface RunLaterFormProps {
  routine: RoutineName;
  isPending: boolean;
  error: string | null;
  onSubmit: (at: Date) => void;
  onCancel: () => void;
}

export function RunLaterForm({ routine, isPending, error, onSubmit, onCancel }: RunLaterFormProps) {
  const inputId = useId();
  const errorId = useId();
  const [initial] = useState(() => {
    const now = new Date();
    return { min: toLocalInputValue(now), value: toLocalInputValue(getTomorrowMorning(now)) };
  });
  const [value, setValue] = useState(initial.value);
  const [inputError, setInputError] = useState<string | null>(null);
  const shownError = inputError ?? error;

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const problem = getInputError(value);
    setInputError(problem);
    if (problem === null && !isPending) onSubmit(new Date(value));
  }

  return (
    <Box noValidate onSubmit={submit} as="form" className="w-64 max-w-full space-y-3 py-1">
      <Box className="space-y-1.5">
        <Text
          htmlFor={inputId}
          as="label"
          variant="body-sm"
          weight="medium"
          tone="fg"
          className="block wrap-break-word"
        >
          Run {routine} once at
        </Text>
        <Input
          id={inputId}
          type="datetime-local"
          value={value}
          min={initial.min}
          required
          aria-invalid={shownError !== null || undefined}
          aria-describedby={shownError === null ? undefined : errorId}
          onChange={event => {
            setValue(event.target.value);
            setInputError(null);
          }}
        />
        {shownError !== null && (
          <Text id={errorId} role="alert" as="p" variant="body-sm" tone="negative">
            {shownError}
          </Text>
        )}
      </Box>
      <HStack justify="end" gap="2">
        <Button type="button" variant="tertiary" size="small" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="small" aria-disabled={isPending || undefined}>
          Schedule run
        </Button>
      </HStack>
    </Box>
  );
}
