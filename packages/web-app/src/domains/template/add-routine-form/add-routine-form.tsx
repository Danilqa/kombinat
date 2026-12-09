import { useId, useState, type ReactNode, type SubmitEvent } from 'react';
import { Loader, Plus, RotateCcw } from 'lucide-react';
import { match } from 'ts-pattern';
import { Button, Card, Icon, Input, SectionHeader, Select, cn } from 'design-system';
import { Box, Text, Grid, HStack } from 'design-system/primitives';
import { agentNameSchema } from 'domains/agent/schemas';
import type { AgentName, AgentOption } from 'domains/agent/types';
import { getAgentLabel } from 'domains/agent/utils';
import { ROUTINE_NAME_PATTERN } from 'domains/routine/constants';
import type { AddRoutineRequest, RoutineSummary } from 'domains/routine/types';
import { describeScheduleValue } from 'domains/routine/utils';
import type { RoutineTemplate } from 'domains/template/types';
import { PromptEditor } from '@web-app/domains/routine/components';

function getFreeName(template: RoutineTemplate, routines: RoutineSummary[]): string {
  const taken = new Set<string>(routines.map(routine => routine.name));
  if (!taken.has(template.id)) return template.id;
  let count = 2;
  while (taken.has(`${template.id}-${count}`)) count += 1;
  return `${template.id}-${count}`;
}

function getNameError(name: string, routines: RoutineSummary[]): string | null {
  if (name === '') return 'Enter a name for the routine';
  if (!ROUTINE_NAME_PATTERN.test(name)) {
    return 'Use lowercase letters, numbers and dashes, such as my-routine';
  }
  if (routines.some(routine => routine.name === name)) {
    return 'A routine with this name exists. Choose another name';
  }
  return null;
}

interface FieldProps {
  id: string;
  label: string;
  hint: ReactNode;
  error: string | null;
  children: ReactNode;
}

function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <Box className="space-y-1.5">
      <Text htmlFor={id} as="label" variant="body-sm" weight="medium" tone="fg" className="block">
        {label}
      </Text>
      {children}
      <Text
        as="p"
        id={`${id}-hint`}
        variant="body-sm"
        tone={error === null ? 'muted' : 'negative'}
        className="wrap-anywhere"
      >
        {error ?? hint}
      </Text>
    </Box>
  );
}

// The template's model stays in the list even when the machine doesn't name it.
function getModels(option: AgentOption | undefined, model: string | null): string[] {
  const models = option?.models ?? [];
  return model === null || models.includes(model) ? models : [model, ...models];
}

function getModelHint(agent: AgentName, model: string | null, template: RoutineTemplate): string {
  if (model === null) return `The model ${getAgentLabel(agent)} is set up to use`;
  if (agent === template.agent && model === template.model) return 'The model of the template';
  return template.model === null
    ? 'The template leaves the model to the agent'
    : `The template uses ${template.model}`;
}

interface SubmitProps {
  isPending: boolean;
  error: string | null;
  className?: string;
}

function Submit({ isPending, error, className }: SubmitProps) {
  return (
    <Box className={cn('space-y-3', className)}>
      <Button
        type="submit"
        phoneSize="field"
        className="w-full"
        aria-disabled={isPending || undefined}
      >
        {isPending ? <Icon icon={Loader} size="sm" spin="regular" /> : <Plus aria-hidden="true" />}
        Add routine
      </Button>
      {error !== null && (
        <Text role="alert" as="p" variant="body-sm" tone="negative" className="wrap-anywhere">
          {error}
        </Text>
      )}
    </Box>
  );
}

interface AddRoutineFormProps {
  template: RoutineTemplate;
  routines: RoutineSummary[];
  agents: AgentOption[];
  agent: AgentName;
  model: string | null;
  isPending: boolean;
  error: string | null;
  onAgentChange: (agent: AgentName) => void;
  onModelChange: (model: string | null) => void;
  onSubmit: (request: AddRoutineRequest) => void;
}

export function AddRoutineForm({
  template,
  routines,
  agents,
  agent,
  model,
  isPending,
  error,
  onAgentChange,
  onModelChange,
  onSubmit,
}: AddRoutineFormProps) {
  const nameId = useId();
  const cwdId = useId();
  const scheduleId = useId();
  const agentId = useId();
  const modelId = useId();
  const [typedName, setTypedName] = useState<string | null>(null);
  const [cwd, setCwd] = useState(template.cwd);
  const [schedule, setSchedule] = useState(template.schedule ?? 'manual');
  const [prompt, setPrompt] = useState(template.prompt);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const name = typedName ?? getFreeName(template, routines);
  const nameError = getNameError(name, routines);
  const scheduleLabel = describeScheduleValue(schedule);
  const scheduleError =
    scheduleLabel === null ? 'Enter a cron schedule, such as 0 9 * * 1-5, or manual' : null;
  const cwdError = isSubmitted && cwd.trim() === '' ? 'Enter the folder the agent works in' : null;
  const agentOption = agents.find(option => option.name === agent);
  const hasAgentChoice = agents.some(option => option.name === template.agent);
  const isAgentMissing = agentOption?.isInstalled === false;
  const isPromptBlank = prompt.trim() === '';
  const isPromptChanged = prompt !== template.prompt;
  const promptHint = match(template.agent)
    .with('command', () => 'The command gets this text as its input')
    .with('claude', 'codex', () => 'Change it to fit your project')
    .exhaustive();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    setIsSubmitted(true);
    if (
      isPending ||
      nameError !== null ||
      scheduleError !== null ||
      cwd.trim() === '' ||
      isPromptBlank
    ) {
      return;
    }
    onSubmit({
      template: template.id,
      name,
      cwd: cwd.trim(),
      schedule: schedule.trim(),
      agent,
      model,
      prompt,
    });
  }

  return (
    <Box as="form" noValidate onSubmit={submit}>
      <Grid align="start" gap="10" className="lg:grid-cols-main-aside lg:gap-6">
        <Box as="section" className="min-w-0 lg:col-start-2 lg:row-start-1">
          <SectionHeader.Root>Add to your routines</SectionHeader.Root>
          <Card.Root padding="medium" className="gap-4">
            <Field
              id={nameId}
              label="Name"
              hint={`routines/${name}.md`}
              error={typedName === null && !isSubmitted ? null : nameError}
            >
              <Input
                id={nameId}
                value={name}
                onChange={event => setTypedName(event.target.value)}
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={(typedName !== null || isSubmitted) && nameError !== null}
                aria-describedby={`${nameId}-hint`}
                isMono
              />
            </Field>
            <Field id={cwdId} label="Working directory" hint={template.folderHint} error={cwdError}>
              <Input
                id={cwdId}
                value={cwd}
                onChange={event => setCwd(event.target.value)}
                placeholder="~/code/my-app"
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={cwdError !== null}
                aria-describedby={`${cwdId}-hint`}
                isMono
              />
            </Field>
            <Field id={scheduleId} label="Schedule" hint={scheduleLabel} error={scheduleError}>
              <Input
                id={scheduleId}
                value={schedule}
                onChange={event => setSchedule(event.target.value)}
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={scheduleError !== null}
                aria-describedby={`${scheduleId}-hint`}
                isMono
              />
            </Field>
            {hasAgentChoice && (
              <>
                <Field
                  id={agentId}
                  label="Agent"
                  hint="Installed on this machine"
                  error={
                    isAgentMissing
                      ? `${getAgentLabel(agent)} isn't installed on this machine`
                      : null
                  }
                >
                  <Select
                    id={agentId}
                    value={agent}
                    onChange={event => onAgentChange(agentNameSchema.parse(event.target.value))}
                    aria-invalid={isAgentMissing}
                    aria-describedby={`${agentId}-hint`}
                    isMono
                  >
                    {agents.map(option => (
                      <option
                        key={option.name}
                        value={option.name}
                        disabled={!option.isInstalled && option.name !== agent}
                      >
                        {getAgentLabel(option.name)}
                        {option.isInstalled ? '' : ' (not installed)'}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  id={modelId}
                  label="Model"
                  hint={getModelHint(agent, model, template)}
                  error={null}
                >
                  <Select
                    id={modelId}
                    value={model ?? ''}
                    onChange={event =>
                      onModelChange(event.target.value === '' ? null : event.target.value)
                    }
                    aria-invalid={false}
                    aria-describedby={`${modelId}-hint`}
                    isMono
                  >
                    {(model === null || agent !== template.agent) && (
                      <option value="">Default</option>
                    )}
                    {getModels(agentOption, model).map(name => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </>
            )}
            <Submit isPending={isPending} error={error} className="max-lg:hidden" />
          </Card.Root>
        </Box>
        <Box as="section" className="min-w-0 lg:col-start-1 lg:row-start-1">
          <SectionHeader.Root>Prompt</SectionHeader.Root>
          <PromptEditor
            value={prompt}
            submitLabel="add"
            inputClassName="field-sizing-content min-h-48"
            onChange={setPrompt}
            footer={
              <HStack as="span" align="center" gap="2" className="min-h-7 min-w-0">
                {isSubmitted && isPromptBlank ? (
                  <Text tone="negative">Enter a prompt for the agent</Text>
                ) : (
                  <Text className="min-w-0 truncate">
                    {isPromptChanged ? 'Changed from the template' : promptHint}
                  </Text>
                )}
                {isPromptChanged && (
                  <Button
                    type="button"
                    variant="tertiary"
                    size="small"
                    onClick={() => setPrompt(template.prompt)}
                  >
                    <RotateCcw aria-hidden="true" />
                    Reset
                  </Button>
                )}
              </HStack>
            }
          />
        </Box>
      </Grid>
      {/* Below the two columns, the form is longer than the screen, so the button stays in reach. */}
      <Box surface="fade-up" className="sticky bottom-0 z-raised pt-6 pb-safe-4 lg:hidden">
        <Submit isPending={isPending} error={error} className="sm:ml-auto sm:w-60" />
      </Box>
    </Box>
  );
}
