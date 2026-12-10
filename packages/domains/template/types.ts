import type { AgentName } from '../agent/types';
import type { RoutineTemplateId } from './ids';

export type RoutineTemplateCategory = 'code' | 'product' | 'watch' | 'reports' | 'home';

export type RoutineTemplateNeed = 'git-repository' | 'github-cli' | 'macos';

// What a routine file starts from. The user sets the name and folder, and may change the schedule, agent, model and prompt.
export interface RoutineTemplate {
  id: RoutineTemplateId;
  category: RoutineTemplateCategory;
  title: string;
  description: string;
  needs: RoutineTemplateNeed[];
  schedule: string | null;
  cwd: string;
  folderHint: string;
  agent: AgentName;
  model: string | null;
  effort: string | null;
  permissionMode: string | null;
  timeoutMinutes: number;
  retries: number;
  worktree: boolean;
  memory: boolean;
  check: string | null;
  command: string | null;
  prompt: string;
}
