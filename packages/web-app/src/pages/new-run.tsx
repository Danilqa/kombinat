import { useRef, useState, type SubmitEvent } from 'react';
import { Loader, Play } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { Button, ErrorState, Icon, LoadingState, PageHeader } from 'design-system';
import { Text, Box, HStack } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import { PromptEditor, RoutinePicker } from '@web-app/domains/routine/components';
import { useRoutines, useStartRoutineRunWithPrompt } from '@web-app/domains/routine/queries';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { RUNS_PATH, getRunPath } from '@web-app/paths';

const FORM_ID = 'new-run';

export function NewRunPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [routineName, setRoutineName] = useState<RoutineName | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const { data, error, isPending } = useRoutines({ isPolling: true });
  const startRun = useStartRoutineRunWithPrompt(
    (runId, startedRoutine) =>
      void navigate(getRunPath(startedRoutine, runId), { state: { isStarting: true } }),
  );
  const routine = data?.find(candidate => candidate.name === routineName) ?? null;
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

  // Back to the page it was opened from, or to Runs when the page was opened by its URL.
  function cancel() {
    if (location.key === 'default') void navigate(RUNS_PATH);
    else void navigate(-1);
  }

  return (
    <Box>
      <DocumentTitle title="New run" />
      <Breadcrumbs
        crumbs={[{ label: 'Runs', to: RUNS_PATH }, { label: 'New run' }]}
        aside={
          <HStack align="center" gap="2" className="min-w-0">
            {startRun.error && (
              <Text
                role="alert"
                variant="body-sm"
                tone="negative"
                className="max-w-56 animate-in truncate duration-md fade-in slide-in-from-right-1"
                title={startRun.error.message}
              >
                {startRun.error.message}
              </Text>
            )}
            <Button type="button" variant="tertiary" size="small" onClick={cancel}>
              Cancel
            </Button>
            <Button
              type="submit"
              form={FORM_ID}
              size="small"
              aria-disabled={isUnavailable || undefined}
            >
              {startRun.isPending || isRunning ? (
                <Icon icon={Loader} size="sm" spin="regular" />
              ) : (
                <Icon
                  icon={Play}
                  size="sm"
                  isFilled
                  className="transition-transform duration-md ease-out-quint group-hover/button:translate-x-0.5"
                />
              )}
              {isRunning ? 'Running' : 'Run'}
            </Button>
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
      {error && <ErrorState message={error.message} />}
      {isPending && <LoadingState />}
      {data && (
        <Box as="form" id={FORM_ID} onSubmit={submit}>
          <PromptEditor
            value={prompt}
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
      )}
    </Box>
  );
}
