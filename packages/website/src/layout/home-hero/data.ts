import { Calendar, RefreshCw, Webhook, Workflow, type LucideIcon } from 'lucide-react';

export type AgentLogoKind = 'claude' | 'openai';

export interface DiagramTrigger {
  title: string;
  icon: LucideIcon;
}

export const TRIGGERS: DiagramTrigger[] = [
  { title: 'Schedule', icon: Calendar },
  { title: 'Polling', icon: RefreshCw },
  { title: 'Webhook', icon: Webhook },
  { title: 'Workflows', icon: Workflow },
];

// Routines from far-apart jobs, so a reader sees that a routine can be anything an agent can do.
export const ROUTINE_FILES = [
  'prod-incident-resolver.md',
  'gtm-lead-researcher.md',
  'pr-agent-code-review.md',
  'competitors-watch.md',
  'apartment-hunter.md',
];

export const HUB_TITLE = 'Kombinat';
export const HUB_NOTE = 'Your machine, environment and subscription';
