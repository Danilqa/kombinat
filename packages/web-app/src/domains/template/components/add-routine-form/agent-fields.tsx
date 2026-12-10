import { useId } from 'react';
import { Select } from 'design-system';
import { agentNameSchema } from 'domains/agent/schemas';
import type { AgentName, AgentOption } from 'domains/agent/types';
import { getAgentLabel } from 'domains/agent/utils';
import type { RoutineTemplate } from 'domains/template/types';
import { getTemplateModelHint, listModelChoices } from 'domains/template/utils';
import { Field } from './field';

interface AgentFieldsProps {
  template: RoutineTemplate;
  agents: AgentOption[];
  agent: AgentName;
  model: string | null;
  onAgentChange: (agent: AgentName) => void;
  onModelChange: (model: string | null) => void;
}

export function AgentFields({
  template,
  agents,
  agent,
  model,
  onAgentChange,
  onModelChange,
}: AgentFieldsProps) {
  const agentId = useId();
  const modelId = useId();
  const agentOption = agents.find(option => option.name === agent);
  const isAgentMissing = agentOption?.isInstalled === false;
  return (
    <>
      <Field
        id={agentId}
        label="Agent"
        hint="Installed on this machine"
        error={isAgentMissing ? `${getAgentLabel(agent)} isn't installed on this machine` : null}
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
        hint={getTemplateModelHint(agent, model, template)}
        error={null}
      >
        <Select
          id={modelId}
          value={model ?? ''}
          onChange={event => onModelChange(event.target.value === '' ? null : event.target.value)}
          aria-invalid={false}
          aria-describedby={`${modelId}-hint`}
          isMono
        >
          {(model === null || agent !== template.agent) && <option value="">Default</option>}
          {listModelChoices(agentOption, model).map(name => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>
      </Field>
    </>
  );
}
