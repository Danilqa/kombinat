import { match } from 'ts-pattern';

import type { AgentName, AgentOption } from '../agent/types';
import { getAgentLabel } from '../agent/utils';
import type { RoutineTemplate, RoutineTemplateCategory, RoutineTemplateNeed } from './types';

export function getTemplateCategoryLabel(category: RoutineTemplateCategory): string {
  return match(category)
    .with('code', () => 'Code')
    .with('product', () => 'Product')
    .with('watch', () => 'Watch')
    .with('reports', () => 'Reports')
    .with('home', () => 'Home')
    .exhaustive();
}

export function getTemplateNeedLabel(need: RoutineTemplateNeed): string {
  return match(need)
    .with('git-repository', () => 'Git repository')
    .with('github-cli', () => 'GitHub CLI')
    .with('macos', () => 'macOS')
    .exhaustive();
}

// A command takes no prompt, model or memory, so a template never changes to one or from one.
export function checkCanUseAgent(template: RoutineTemplate, agent: AgentName): boolean {
  if (agent === template.agent) return true;
  return match(agent)
    .with('claude', 'codex', () => template.command === null)
    .with('command', () => false)
    .exhaustive();
}

// The template's model belongs to its agent. Another agent starts from its own default.
export function getTemplateModel(template: RoutineTemplate, agent: AgentName): string | null {
  return agent === template.agent ? template.model : null;
}

// The template's model stays in the list even when the machine doesn't name it.
export function listModelChoices(option: AgentOption | undefined, model: string | null): string[] {
  const models = option?.models ?? [];
  return model === null || models.includes(model) ? models : [model, ...models];
}

export function getTemplateModelHint(
  agent: AgentName,
  model: string | null,
  template: RoutineTemplate,
): string {
  if (model === null) return `The model ${getAgentLabel(agent)} is set up to use`;
  if (agent === template.agent && model === template.model) return 'The model of the template';
  return template.model === null
    ? 'The template leaves the model to the agent'
    : `The template uses ${template.model}`;
}
