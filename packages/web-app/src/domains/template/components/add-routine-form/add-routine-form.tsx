import { useId, useState, type SubmitEvent } from 'react';
import { Card, Input, PromptEditor, SectionHeader } from 'design-system';
import { Box, Grid } from 'design-system/primitives';
import type { AgentName, AgentOption } from 'domains/agent/types';
import type { AddRoutineRequest, RoutineSummary } from 'domains/routine/types';
import { getFreeRoutineName, getRoutineNameError } from 'domains/routine/name';
import { describeScheduleValue } from 'domains/routine/utils';
import type { RoutineTemplate } from 'domains/template/types';
import { AgentFields } from './agent-fields';
import { Field } from './field';
import { PromptFooter } from './prompt-footer';
import { Submit } from './submit';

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
  const [typedName, setTypedName] = useState<string | null>(null);
  const [cwd, setCwd] = useState(template.cwd);
  const [schedule, setSchedule] = useState(template.schedule ?? 'manual');
  const [prompt, setPrompt] = useState(template.prompt);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const name = typedName ?? getFreeRoutineName(template.id, routines);
  const nameError = getRoutineNameError(name, routines);
  const scheduleLabel = describeScheduleValue(schedule);
  const scheduleError =
    scheduleLabel === null ? 'Enter a cron schedule, such as 0 9 * * 1-5, or manual' : null;
  const cwdError = isSubmitted && cwd.trim() === '' ? 'Enter the folder the agent works in' : null;
  const hasAgentChoice = agents.some(option => option.name === template.agent);
  const isPromptBlank = prompt.trim() === '';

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
              <AgentFields
                template={template}
                agents={agents}
                agent={agent}
                model={model}
                onAgentChange={onAgentChange}
                onModelChange={onModelChange}
              />
            )}
            <Submit isPending={isPending} error={error} className="max-lg:hidden" />
          </Card.Root>
        </Box>
        <Box as="section" className="min-w-0 lg:col-start-1 lg:row-start-1">
          <SectionHeader.Root>Prompt</SectionHeader.Root>
          <PromptEditor
            value={prompt}
            label="Prompt"
            submitLabel="add"
            inputClassName="field-sizing-content min-h-48"
            onChange={setPrompt}
            footer={
              <PromptFooter
                template={template}
                prompt={prompt}
                isPromptBlank={isPromptBlank}
                isSubmitted={isSubmitted}
                onReset={() => setPrompt(template.prompt)}
              />
            }
          />
        </Box>
      </Grid>
      {/* Below the two columns, the form is longer than the screen, so the button stays in reach. */}
      <Box surface="fade-up" className="sticky bottom-0 z-raised pb-above-dock pt-6 lg:hidden">
        <Submit isPending={isPending} error={error} className="sm:ml-auto sm:w-60" />
      </Box>
    </Box>
  );
}
