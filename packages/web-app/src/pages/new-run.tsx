import { useRef, useState, type ReactNode, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router';
import { Button, ErrorState, InlineError, PageHeader, PromptEditor } from 'design-system';
import { Text, Box, HStack } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import { RoutinePicker, RunButton } from '@web-app/domains/routine/components';
import { useRoutines, useStartRoutineRunWithPrompt } from '@web-app/domains/routine/queries';
import { useNavigateBack, useTransitionMutation } from '@web-app/hooks';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { RUNS_PATH, getRunPath } from '@web-app/paths';
import { QueryErrorBoundary } from '@web-app/query-boundary';

const FORM_ID = 'new-run';

interface NewRunFrameProps {
  startError?: Error | null;
  isRunning?: boolean;
  isStartPending?: boolean;
  isUnavailable?: boolean;
  children: ReactNode;
}

function NewRunFrame({
  startError = null,
  isRunning = false,
  isStartPending = false,
  isUnavailable = true,
  children,
}: NewRunFrameProps) {
  const cancel = useNavigateBack(RUNS_PATH);

  return (
    <>
      <Breadcrumbs
        crumbs={[{ label: 'Runs', to: RUNS_PATH }, { label: 'New run' }]}
        aside={
          <HStack align="center" gap="2" className="min-w-0">
            {startError && <InlineError message={startError.message} />}
            <Button type="button" variant="tertiary" size="small" onClick={cancel}>
              Cancel
            </Button>
            <RunButton
              type="submit"
              form={FORM_ID}
              label="Run"
              isRunning={isRunning}
              isPending={isStartPending}
              aria-disabled={isUnavailable || undefined}
            />
          </HStack>
        }
      />
      <Box as="header" className="mb-6 space-y-1">
        <PageHeader.Title>New run</PageHeader.Title>
        <Text as="p" variant="body" tone="secondary" className="max-w-3xl">
          The prompt runs once in a routine&apos;s folder, with its agent and settings. The routine
          file stays as it is.
        </Text>
      </Box>
      {children}
    </>
  );
}

function NewRunForm() {
  const navigate = useNavigate();
  const [routineName, setRoutineName] = useState<RoutineName | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const { data, error } = useRoutines({ isPolling: true });
  const startRun = useTransitionMutation(
    useStartRoutineRunWithPrompt(
      (runId, startedRoutine) =>
        void navigate(getRunPath(startedRoutine, runId), { state: { isStarting: true } }),
    ),
  );
  const routine = data.find(candidate => candidate.name === routineName) ?? null;
  const isRunning = routine?.running === true;
  const isUnavailable = isRunning || startRun.isPending || prompt.trim() === '';

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (isUnavailable) return;
    if (routine === null) setIsPickerOpen(true);
    else startRun.mutate({ routine: routine.name, prompt });
  }

  function chooseRoutine(name: RoutineName) {
    startRun.reset();
    setRoutineName(name);
    promptRef.current?.focus();
  }

  return (
    <NewRunFrame
      startError={startRun.error}
      isRunning={isRunning}
      isStartPending={startRun.isPending}
      isUnavailable={isUnavailable}
    >
      {error && <ErrorState message={error.message} />}
      <Box as="form" id={FORM_ID} onSubmit={submit}>
        <PromptEditor
          value={prompt}
          label="Prompt"
          submitLabel="run"
          onChange={setPrompt}
          ref={promptRef}
          placeholder="What should the agent do?"
          autoFocus
          header={
            <>
              <RoutinePicker
                routines={data}
                value={routineName}
                onChange={chooseRoutine}
                isOpen={isPickerOpen}
                onOpenChange={setIsPickerOpen}
              />
              {routine && (
                <Text className="min-w-0 truncate" title={routine.cwd}>
                  {routine.cwd}
                </Text>
              )}
            </>
          }
        />
      </Box>
    </NewRunFrame>
  );
}

export function NewRunPage() {
  return (
    <Box>
      <DocumentTitle title="New run" />
      <QueryErrorBoundary
        renderError={error => (
          <NewRunFrame>
            <ErrorState message={error.message} />
          </NewRunFrame>
        )}
      >
        <NewRunForm />
      </QueryErrorBoundary>
    </Box>
  );
}
