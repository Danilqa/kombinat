import { useState, type ReactNode, type SubmitEvent } from 'react';
import { RotateCcw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { Button, ErrorState, InlineError, PageHeader, PromptEditor, Icon } from 'design-system';
import { Text, Box, HStack } from 'design-system/primitives';
import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import { RunButton } from '@web-app/domains/routine/components';
import { useRoutine, useStartRoutineRunWithPrompt } from '@web-app/domains/routine/queries';
import { useNavigateBack, useTransitionMutation } from '@web-app/hooks';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { ROUTINES_PATH, getRoutinePath, getRunPath } from '@web-app/paths';
import { QueryErrorBoundary } from '@web-app/query-boundary';

const FORM_ID = 'change-prompt';

interface ChangePromptFrameProps {
  name: RoutineName;
  aside?: ReactNode;
  children: ReactNode;
}

function ChangePromptFrame({ name, aside, children }: ChangePromptFrameProps) {
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { label: 'Routines', to: ROUTINES_PATH },
          { label: name, to: getRoutinePath(name) },
        ]}
        aside={aside}
      />
      <Box as="header" className="mb-6 space-y-1">
        <PageHeader.Title>Change prompt and run</PageHeader.Title>
        <Text as="p" variant="body" tone="secondary" className="max-w-3xl">
          The prompt below runs once. The routine file stays as it is.
        </Text>
      </Box>
      {children}
    </>
  );
}

interface ChangePromptFormProps {
  name: RoutineName;
}

function ChangePromptForm({ name }: ChangePromptFormProps) {
  const navigate = useNavigate();
  const [changedPrompt, setChangedPrompt] = useState<string | null>(null);
  const { data, error } = useRoutine(name, { isPolling: true });
  const startRun = useTransitionMutation(
    useStartRoutineRunWithPrompt(
      (runId, routine) =>
        void navigate(getRunPath(routine, runId), { state: { isStarting: true } }),
    ),
  );
  const prompt = changedPrompt ?? data.prompt;
  const isChanged = changedPrompt !== null && changedPrompt !== data.prompt;
  const isUnavailable = data.running || startRun.isPending || prompt.trim() === '';
  const cancel = useNavigateBack(getRoutinePath(name));

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!isUnavailable) startRun.mutate({ routine: name, prompt });
  }

  return (
    <ChangePromptFrame
      name={name}
      aside={
        <HStack align="center" gap="2" className="min-w-0">
          {startRun.error && <InlineError message={startRun.error.message} />}
          {isChanged && (
            <Button
              type="button"
              variant="tertiary"
              size="small"
              onClick={() => setChangedPrompt(null)}
            >
              <Icon icon={RotateCcw} size="sm" />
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
      }
    >
      {error && <ErrorState message={error.message} />}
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
    </ChangePromptFrame>
  );
}

export function ChangePromptPage() {
  const name = routineNameSchema.parse(useParams<'name'>().name ?? '');

  return (
    <Box>
      <DocumentTitle title={`Change prompt of ${name}`} />
      <QueryErrorBoundary
        renderError={error => (
          <ChangePromptFrame name={name}>
            <ErrorState message={error.message} />
          </ChangePromptFrame>
        )}
      >
        <ChangePromptForm name={name} />
      </QueryErrorBoundary>
    </Box>
  );
}
