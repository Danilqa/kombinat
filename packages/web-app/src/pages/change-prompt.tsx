import { useState, type SubmitEvent } from 'react';
import { RotateCcw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import {
  Button,
  ErrorState,
  InlineError,
  LoadingState,
  PageHeader,
  PromptEditor,
} from 'design-system';
import { Text, Box, HStack } from 'design-system/primitives';
import { routineNameSchema } from 'domains/routine/ids';
import { RunButton } from '@web-app/domains/routine/components';
import { useRoutine, useStartRoutineRunWithPrompt } from '@web-app/domains/routine/queries';
import { useNavigateBack, useTransitionMutation } from '@web-app/hooks';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { ROUTINES_PATH, getRoutinePath, getRunPath } from '@web-app/paths';

const FORM_ID = 'change-prompt';

export function ChangePromptPage() {
  const name = routineNameSchema.parse(useParams<'name'>().name ?? '');
  const navigate = useNavigate();
  const [changedPrompt, setChangedPrompt] = useState<string | null>(null);
  const { data, error, isPending } = useRoutine(name, { isPolling: true });
  const startRun = useTransitionMutation(
    useStartRoutineRunWithPrompt(
      (runId, routine) =>
        void navigate(getRunPath(routine, runId), { state: { isStarting: true } }),
    ),
  );
  const prompt = changedPrompt ?? data?.prompt ?? '';
  const isChanged = changedPrompt !== null && changedPrompt !== data?.prompt;
  const isUnavailable = data?.running !== false || startRun.isPending || prompt.trim() === '';

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!isUnavailable) startRun.mutate({ routine: name, prompt });
  }

  // Back to the page it was opened from, or to the routine when the page was opened by its URL.
  const cancel = useNavigateBack(getRoutinePath(name));

  return (
    <Box>
      <DocumentTitle title={`Change prompt of ${name}`} />
      <Breadcrumbs
        crumbs={[
          { label: 'Routines', to: ROUTINES_PATH },
          { label: name, to: getRoutinePath(name) },
        ]}
        aside={
          data && (
            <HStack align="center" gap="2" className="min-w-0">
              {startRun.error && <InlineError message={startRun.error.message} />}
              {isChanged && (
                <Button
                  type="button"
                  variant="tertiary"
                  size="small"
                  onClick={() => setChangedPrompt(null)}
                >
                  <RotateCcw aria-hidden="true" />
                  Reset
                </Button>
              )}
              <Button type="button" variant="tertiary" size="small" onClick={cancel}>
                Cancel
              </Button>
              <RunButton
                type="submit"
                form={FORM_ID}
                label="Run"
                isRunning={data.running}
                isPending={startRun.isPending}
                aria-disabled={isUnavailable || undefined}
              />
            </HStack>
          )
        }
      />
      <Box as="header" className="mb-6 space-y-1">
        <PageHeader.Title>Change prompt and run</PageHeader.Title>
        <Text as="p" variant="body" tone="secondary" className="max-w-3xl">
          The prompt below runs once. The routine file stays as it is.
        </Text>
      </Box>
      {error && <ErrorState message={error.message} />}
      {isPending && <LoadingState />}
      {data && (
        <Box as="form" id={FORM_ID} onSubmit={submit}>
          <PromptEditor
            value={prompt}
            label="Prompt"
            submitLabel="run"
            onChange={setChangedPrompt}
            footer={
              <Text className="min-w-0 truncate">
                {isChanged ? 'Changed for this run' : data.file}
              </Text>
            }
          />
        </Box>
      )}
    </Box>
  );
}
