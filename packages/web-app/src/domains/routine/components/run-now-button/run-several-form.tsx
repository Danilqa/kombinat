import { useId, useState, type SubmitEvent } from 'react';
import { match } from 'ts-pattern';

import { Button, Input } from 'design-system';
import { Box, Grid, HStack, Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { StartRunRequest } from 'domains/routine/types';
import { MAX_RUNS } from 'domains/run/constants';

const MIN_RUNS = 2;
const DEFAULT_RUNS = 3;

type RunPace = 'queue' | 'parallel';

interface PaceOption {
  pace: RunPace;
  label: string;
}

const PACE_OPTIONS: PaceOption[] = [
  { pace: 'queue', label: 'One after another' },
  { pace: 'parallel', label: 'All at once' },
];

function parseRuns(value: string): number | null {
  const runs = Number(value);
  return value.trim() !== '' && Number.isInteger(runs) && runs >= MIN_RUNS && runs <= MAX_RUNS
    ? runs
    : null;
}

interface RunSeveralFormProps {
  routine: RoutineName;
  isPending: boolean;
  error: string | null;
  onSubmit: (request: StartRunRequest) => void;
  onCancel: () => void;
}

export function RunSeveralForm({
  routine,
  isPending,
  error,
  onSubmit,
  onCancel,
}: RunSeveralFormProps) {
  const inputId = useId();
  const errorId = useId();
  const paceName = useId();
  const [value, setValue] = useState(String(DEFAULT_RUNS));
  const [pace, setPace] = useState<RunPace>('queue');
  const [inputError, setInputError] = useState<string | null>(null);
  const runs = parseRuns(value);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (runs === null) {
      setInputError(`Enter a number from ${MIN_RUNS} to ${MAX_RUNS}`);
      return;
    }
    const maxParallel = match(pace)
      .with('queue', () => 1)
      .with('parallel', () => runs)
      .exhaustive();
    if (!isPending) onSubmit({ runs, maxParallel });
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
          Run {routine}
        </Text>
        <HStack align="center" gap="2">
          <Input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={MIN_RUNS}
            max={MAX_RUNS}
            value={value}
            required
            aria-invalid={inputError !== null || undefined}
            aria-describedby={inputError === null ? undefined : errorId}
            onChange={event => {
              setValue(event.target.value);
              setInputError(null);
            }}
            className="w-20"
          />
          <Text variant="body-sm" tone="secondary">
            times
          </Text>
        </HStack>
        {inputError !== null && (
          <Text id={errorId} role="alert" as="p" variant="body-sm" tone="negative">
            {inputError}
          </Text>
        )}
      </Box>
      <Grid
        as="fieldset"
        radius="md"
        borderSide="all"
        border="default"
        surface="page"
        gap="1"
        className="grid-cols-2 p-0.5"
      >
        <Text as="legend" className="sr-only">
          How the runs start
        </Text>
        {PACE_OPTIONS.map(option => (
          <HStack
            as="label"
            key={option.pace}
            align="center"
            justify="center"
            radius="sm"
            variant="body-sm"
            tone={pace === option.pace ? 'fg' : 'secondary'}
            hoverTone="fg"
            surface={pace === option.pace ? 'overlay' : undefined}
            hasInnerFocusRing
            className="h-7 cursor-pointer px-2 text-center whitespace-nowrap transition-colors max-sm:h-10"
          >
            <input
              type="radio"
              name={paceName}
              value={option.pace}
              checked={pace === option.pace}
              onChange={() => setPace(option.pace)}
              className="sr-only"
            />
            {option.label}
          </HStack>
        ))}
      </Grid>
      {/* Errors from the daemon, such as a routine that is running, are not about the number. */}
      {inputError === null && error !== null && (
        <Text role="alert" as="p" variant="body-sm" tone="negative" className="wrap-break-word">
          {error}
        </Text>
      )}
      <HStack justify="end" gap="2">
        <Button type="button" variant="tertiary" size="small" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="small" aria-disabled={isPending || undefined}>
          {runs === null ? 'Start runs' : `Start ${runs} runs`}
        </Button>
      </HStack>
    </Box>
  );
}
