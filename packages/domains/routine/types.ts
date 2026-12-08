import type { z } from 'zod';

import type { AgentName } from '../agent/types';
import type { RoutineName, RoutineTemplateId } from './ids';
import type {
  addRoutineRequestSchema,
  addedRoutineSchema,
  chainLinkSchema,
  memoryChangeSchema,
  memoryRequestSchema,
  oneTimeRunRequestSchema,
  routineDetailSchema,
  routineMemorySchema,
  routineSummarySchema,
  startRunRequestSchema,
} from './schemas';

export type RoutineSummary = z.infer<typeof routineSummarySchema>;
export type RoutineDetail = z.infer<typeof routineDetailSchema>;
export type ChainLink = z.infer<typeof chainLinkSchema>;
export type StartRunRequest = z.infer<typeof startRunRequestSchema>;
export type OneTimeRunRequest = z.infer<typeof oneTimeRunRequestSchema>;
export type MemoryChange = z.infer<typeof memoryChangeSchema>;
export type RoutineMemory = z.infer<typeof routineMemorySchema>;
export type MemoryRequest = z.infer<typeof memoryRequestSchema>;
export type AddRoutineRequest = z.infer<typeof addRoutineRequestSchema>;
export type AddedRoutine = z.infer<typeof addedRoutineSchema>;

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

// What a routine says about the chain it is part of.
export interface ChainedRoutine {
  name: RoutineName;
  startsAfter: RoutineName | null;
}

// How the routines of a group are doing, from their summaries.
export interface GroupSummary {
  routines: number;
  running: number;
  // The routines whose last run failed, timed out or was aborted.
  failed: number;
  // The tokens of their runs of the last 7 days.
  tokens: number;
}
