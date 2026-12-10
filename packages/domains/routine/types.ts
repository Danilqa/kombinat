import type { z } from 'zod';

import type { Approval } from '../approval/types';
import type { RunRecord } from '../run/types';
import type { RoutineName } from './ids';
import type {
  addRoutineRequestSchema,
  addedRoutineSchema,
  chainConditionSchema,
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
export type ChainCondition = z.infer<typeof chainConditionSchema>;
export type StartRunRequest = z.infer<typeof startRunRequestSchema>;
export type OneTimeRunRequest = z.infer<typeof oneTimeRunRequestSchema>;
export type MemoryChange = z.infer<typeof memoryChangeSchema>;
export type RoutineMemory = z.infer<typeof routineMemorySchema>;
export type MemoryRequest = z.infer<typeof memoryRequestSchema>;
export type AddRoutineRequest = z.infer<typeof addRoutineRequestSchema>;
export type AddedRoutine = z.infer<typeof addedRoutineSchema>;

// What a routine says about the chain it is part of.
export interface ChainedRoutine {
  name: RoutineName;
  startsAfter: RoutineName | null;
}

export interface FlowRoutine extends ChainedRoutine {
  approval: boolean;
}

export interface Flow<T extends ChainedRoutine> {
  start: RoutineName;
  steps: T[][];
}

interface RoutinesFlowStage<T extends ChainedRoutine> {
  kind: 'routines';
  routines: T[];
}

interface ApprovalFlowStage<T extends ChainedRoutine> {
  kind: 'approval';
  routines: T[];
}

export type FlowStage<T extends ChainedRoutine> = RoutinesFlowStage<T> | ApprovalFlowStage<T>;

export type FlowCardState = 'needs_you' | 'working' | 'declined' | 'done';

export interface FlowCard {
  start: RunRecord;
  runs: RunRecord[];
  run: RunRecord;
  approval: Approval | null;
  startStage: number;
  stage: number;
  state: FlowCardState;
}
