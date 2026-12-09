import { match } from 'ts-pattern';

import type { AgentName } from '../agent/types';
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
