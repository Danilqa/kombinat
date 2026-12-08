import type { z } from 'zod';

import type { AgentName } from '../agent/types';
import type { RunRecord } from '../run/types';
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

// A chain from its first routine, step by step: each step holds the routines that start after
// the routines of the step before.
export interface Flow<T extends ChainedRoutine> {
  start: RoutineName;
  steps: T[][];
}

export type FlowCardState = 'working' | 'needs_you' | 'done';

// A run that entered a flow on its own, with the runs it started down the chain. The card shows
// the run that needs the user, the one at work, or else the furthest one.
export interface FlowCard {
  start: RunRecord;
  runs: RunRecord[];
  run: RunRecord;
  startStep: number;
  step: number;
  state: FlowCardState;
}
