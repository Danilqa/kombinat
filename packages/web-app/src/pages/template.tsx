import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Badge, Card, ErrorState, PageHeader } from 'design-system';
import { Text, Box, HStack } from 'design-system/primitives';
import type { AgentName } from 'domains/agent/types';
import { getAgentLabel } from 'domains/agent/utils';
import { routineTemplateIdSchema } from 'domains/template/ids';
import { findRoutineTemplate } from 'domains/template/templates';
import type { RoutineTemplate } from 'domains/template/types';
import { getTemplateModel } from 'domains/template/utils';
import { useAgents } from '@web-app/domains/agent/queries';
import { useAddRoutine, useRoutines } from '@web-app/domains/routine/queries';
import {
  AddRoutineForm,
  TemplateNeedBadge,
  TemplateSettings,
} from '@web-app/domains/template/components';
import { useTransitionMutation } from '@web-app/hooks';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { ROUTINES_PATH, TEMPLATES_PATH, getRoutinePath } from '@web-app/paths';
import { QueryErrorBoundary } from '@web-app/query-boundary';

interface TemplateFormProps {
  template: RoutineTemplate;
  agent: AgentName;
  model: string | null;
  onAgentChange: (agent: AgentName) => void;
  onModelChange: (model: string | null) => void;
}

function TemplateForm({ template, agent, model, onAgentChange, onModelChange }: TemplateFormProps) {
  const navigate = useNavigate();
  const routines = useRoutines();
  const agents = useAgents();
  const add = useTransitionMutation(
    useAddRoutine(
      ({ name, file }) => void navigate(getRoutinePath(name), { state: { addedFile: file } }),
    ),
  );
  const error = routines.error ?? agents.error;
  return (
    <>
      {error && <ErrorState message={error.message} />}
      <AddRoutineForm
        template={template}
        routines={routines.data}
        agents={agents.data}
        agent={agent}
        model={model}
        isPending={add.isPending}
        error={add.error?.message ?? null}
        onAgentChange={onAgentChange}
        onModelChange={onModelChange}
        onSubmit={add.mutate}
      />
    </>
  );
}

interface TemplateViewProps {
  template: RoutineTemplate;
}

function TemplateView({ template }: TemplateViewProps) {
  const [agent, setAgent] = useState(template.agent);
  const [model, setModel] = useState(template.model);

  function changeAgent(next: AgentName) {
    setAgent(next);
    setModel(getTemplateModel(template, next));
  }

  return (
    <>
      <Box as="header" className="mb-6 min-w-0 space-y-3">
        <Box className="space-y-1">
          <PageHeader.Title>{template.title}</PageHeader.Title>
          <Text as="p" variant="body" tone="secondary" className="max-w-3xl">
            {template.description}
          </Text>
        </Box>
        <HStack isWrapping align="center" gap="1.5">
          <Badge size="small">{getAgentLabel(agent)}</Badge>
          {model !== null && (
            <Badge size="small" isMono>
              {model}
            </Badge>
          )}
          {template.needs.length > 0 && (
            <Text variant="body-sm" tone="muted" className="ml-1">
              Needs
            </Text>
          )}
          {template.needs.map(need => (
            <TemplateNeedBadge key={need} need={need} />
          ))}
        </HStack>
      </Box>
      <Box className="space-y-10">
        <Card.Root>
          <TemplateSettings template={template} isTemplateAgent={agent === template.agent} />
        </Card.Root>
        <QueryErrorBoundary>
          <TemplateForm
            template={template}
            agent={agent}
            model={model}
            onAgentChange={changeAgent}
            onModelChange={setModel}
          />
        </QueryErrorBoundary>
      </Box>
    </>
  );
}

export function TemplatePage() {
  const id = routineTemplateIdSchema.parse(useParams<'id'>().id ?? '');
  const template = findRoutineTemplate(id);

  return (
    <Box>
      <DocumentTitle title={template?.title ?? 'Template'} />
      <Breadcrumbs
        crumbs={[
          { label: 'Routines', to: ROUTINES_PATH },
          { label: 'Templates', to: TEMPLATES_PATH },
        ]}
      />
      {template === null ? (
        <ErrorState message={`There is no template named ${id}`} />
      ) : (
        <TemplateView key={template.id} template={template} />
      )}
    </Box>
  );
}
