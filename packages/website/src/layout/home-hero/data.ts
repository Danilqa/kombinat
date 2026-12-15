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

export const ROUTINE_FILES = [
  'prod-incident-resolver.md',
  'gtm-lead-researcher.md',
  'pr-agent-code-review.md',
  'competitors-watch.md',
  'apartment-hunter.md',
];

export const HUB_TITLE = 'Kombinat';
export interface HubNote {
  lead: string;
  word: string;
}

// The angle runs clockwise from three o'clock, as on screen: 90 is below the hub, 270 above it.
export interface HubNotePlacement {
  note: HubNote;
  angle: number;
}

export const HUB_NOTE_PLACEMENTS: HubNotePlacement[] = [
  { note: { lead: 'Your', word: 'machine' }, angle: 180 },
  { note: { lead: 'Your', word: 'environment' }, angle: 335 },
  { note: { lead: 'Your', word: 'subscription' }, angle: 35 },
];
