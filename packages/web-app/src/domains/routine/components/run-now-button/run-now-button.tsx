import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { match } from 'ts-pattern';
import { ButtonGroup, InlineError, Popover } from 'design-system';
import { Text, HStack } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { StartRunRequest } from 'domains/routine/types';
import { formatDayTime } from 'utils/date-time';
import { useTransitionMutation } from '@web-app/hooks';
import { useScheduleOneTimeRun, useStartRoutineRun } from '../../queries';
import { RunButton } from '../run-button';
import { RunLaterForm } from './run-later-form';
import { RunSeveralForm } from './run-several-form';
import { RunNowMenu, type RunNowForm, type RunNowVariant } from './run-now-menu';
import { RunNowStatus } from './run-now-status';

const SCHEDULED_NOTE_MS = 4000;

function getButtonError(
  openForm: RunNowForm | null,
  startError: Error | null,
  scheduleError: Error | null,
): Error | null {
  return openForm === null ? (startError ?? scheduleError) : null;
}

interface RunNowButtonProps {
  routine: RoutineName;
  runs: number;
  isRunning: boolean;
  variant?: RunNowVariant;
  menu?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

export function RunNowButton({
  routine,
  runs,
  isRunning,
  variant = 'primary',
  menu,
  ref,
}: RunNowButtonProps) {
  const [openForm, setOpenForm] = useState<RunNowForm | null>(null);
  // Kept while the popover closes, so its content does not change under the fade.
  const [shownForm, setShownForm] = useState<RunNowForm>('later');
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const startRun = useTransitionMutation(useStartRoutineRun(routine, () => setOpenForm(null)));
  const scheduleRun = useTransitionMutation(
    useScheduleOneTimeRun(routine, () => setOpenForm(null)),
  );
  // aria-disabled instead of disabled keeps keyboard focus on the button after it is pressed.
  const isUnavailable = isRunning || startRun.isPending;
  const error = getButtonError(openForm, startRun.error, scheduleRun.error);
  const scheduledTime = scheduleRun.isSuccess
    ? formatDayTime(scheduleRun.variables.toISOString())
    : null;
  const { isSuccess: isScheduled, reset: resetScheduleRun } = scheduleRun;

  useEffect(() => {
    if (!isScheduled) return;
    const timeout = setTimeout(resetScheduleRun, SCHEDULED_NOTE_MS);
    return () => clearTimeout(timeout);
  }, [isScheduled, resetScheduleRun]);

  function runNow() {
    if (isUnavailable) return;
    scheduleRun.reset();
    startRun.mutate(undefined);
  }

  // A routine that is running answers with why, which the form shows.
  function runSeveral(request: StartRunRequest) {
    if (startRun.isPending) return;
    scheduleRun.reset();
    startRun.mutate(request);
  }

  function runLater(at: Date) {
    startRun.reset();
    scheduleRun.mutate(at);
  }

  function toggleForm(form: RunNowForm | null) {
    startRun.reset();
    scheduleRun.reset();
    setOpenForm(form);
    if (form !== null) setShownForm(form);
  }

  return (
    <HStack align="center" justify="end" gap="2" className="min-w-0">
      <RunNowStatus
        routine={routine}
        runs={runs}
        isStarted={startRun.isSuccess}
        startedRuns={startRun.variables?.runs}
        scheduledTime={scheduledTime}
      />
      {error && <InlineError message={error.message} />}
      <Popover.Root
        open={openForm !== null}
        onOpenChange={isOpen => {
          if (!isOpen) toggleForm(null);
        }}
      >
        <Popover.Anchor asChild>
          <ButtonGroup>
            <RunButton
              ref={ref}
              variant={variant}
              label="Run now"
              isRunning={isRunning}
              isPending={startRun.isPending}
              aria-disabled={isUnavailable || undefined}
              segment={menu ? 'first' : 'alone'}
              onClick={runNow}
            >
              <Text className="sr-only"> {routine}</Text>
            </RunButton>
            {menu && (
              <RunNowMenu
                routine={routine}
                variant={variant}
                menu={menu}
                scheduledTime={scheduledTime}
                isUnavailable={isUnavailable}
                triggerRef={menuTriggerRef}
                onScheduledNoteClose={resetScheduleRun}
                onRunLater={runLater}
                onFormOpen={toggleForm}
              />
            )}
          </ButtonGroup>
        </Popover.Anchor>
        <Popover.Content
          align="end"
          aria-label={match(shownForm)
            .with('several', () => `Run ${routine} several times`)
            .with('later', () => `Run ${routine} once later`)
            .exhaustive()}
          onClick={event => event.stopPropagation()}
          // It opens from the menu, which has no trigger of its own to return the focus to.
          onCloseAutoFocus={event => {
            event.preventDefault();
            menuTriggerRef.current?.focus();
          }}
        >
          {match(shownForm)
            .with('several', () => (
              <RunSeveralForm
                routine={routine}
                isPending={startRun.isPending}
                error={startRun.error?.message ?? null}
                onSubmit={runSeveral}
                onCancel={() => toggleForm(null)}
              />
            ))
            .with('later', () => (
              <RunLaterForm
                routine={routine}
                isPending={scheduleRun.isPending}
                error={scheduleRun.error?.message ?? null}
                onSubmit={runLater}
                onCancel={() => toggleForm(null)}
              />
            ))
            .exhaustive()}
        </Popover.Content>
      </Popover.Root>
    </HStack>
  );
}
