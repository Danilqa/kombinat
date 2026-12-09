import { useState, type SubmitEvent } from 'react';
import { Loader, Play, RotateCcw } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { Button, ErrorState, Icon, LoadingState, PageHeader } from 'design-system';
import { Text, Box, HStack } from 'design-system/primitives';
import { routineNameSchema } from 'domains/routine/ids';
import { PromptEditor } from '@web-app/domains/routine/components';
import { useRoutine, useStartRoutineRunWithPrompt } from '@web-app/domains/routine/queries';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { ROUTINES_PATH, getRoutinePath, getRunPath } from '@web-app/paths';

const FORM_ID = 'change-prompt';

export function ChangePromptPage() {
  const name = routineNameSchema.parse(useParams<'name'>().name ?? '');
  const navigate = useNavigate();
  const location = useLocation();
  const [changedPrompt, setChangedPrompt] = useState<string | null>(null);
  const { data, error, isPending } = useRoutine(name, { isPolling: true });
  const startRun = useStartRoutineRunWithPrompt(
    (runId, routine) => void navigate(getRunPath(routine, runId), { state: { isStarting: true } }),
  );
  const prompt = changedPrompt ?? data?.prompt ?? '';
  const isChanged = changedPrompt !== null && changedPrompt !== data?.prompt;
  const isUnavailable = data?.running !== false || startRun.isPending || prompt.trim() === '';

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!isUnavailable) startRun.mutate({ routine: name, prompt });
  }

  // Back to the page it was opened from, or to the routine when the page was opened by its URL.
  function cancel() {
    if (location.key === 'default') void navigate(getRoutinePath(name));
    else void navigate(-1);
  }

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
              <Button
                type="submit"
                form={FORM_ID}
                size="small"
                aria-disabled={isUnavailable || undefined}
              >
                {startRun.isPending || data.running ? (
                  <Icon icon={Loader} size="sm" spin="regular" />
                ) : (
                  <Icon
                    icon={Play}
                    size="sm"
                    isFilled
                    className="transition-transform duration-md ease-out-quint group-hover/button:translate-x-0.5"
                  />
                )}
                {data.running ? 'Running' : 'Run'}
              </Button>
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
