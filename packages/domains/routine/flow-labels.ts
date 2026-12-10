import { match } from 'ts-pattern';

import type { RunTrigger } from '../run/types';
import { getChainConditionLabel } from './chain';
import { listFlowStages } from './flows';
import type { Flow, FlowRoutine, RoutineSummary } from './types';

const namesFormatter = new Intl.ListFormat('en', { type: 'conjunction' });
const choicesFormatter = new Intl.ListFormat('en', { type: 'disjunction' });

export function getFlowTrigger(
  routine: Pick<RoutineSummary, 'schedule' | 'webhook' | 'poll'>,
): RunTrigger {
  if (routine.schedule !== null) return 'schedule';
  if (routine.webhook) return 'webhook';
  return routine.poll === null ? 'manual' : 'poll';
}

export function getRoutineNote(
  routine: Pick<
    RoutineSummary,
    'description' | 'scheduleHuman' | 'startsAfter' | 'startsWhen' | 'approval'
  >,
): string {
  if (routine.description.trim() !== '') return routine.description;
  if (routine.startsAfter === null || routine.startsWhen === null) return routine.scheduleHuman;
  const condition = getChainConditionLabel(routine.startsWhen, {
    subject: routine.startsAfter,
    hasApproval: routine.approval,
  });
  return `Starts ${condition}`;
}

export function getApprovalNote(routines: FlowRoutine[]): string {
  const reviewed = [...new Set(routines.flatMap(({ startsAfter }) => startsAfter ?? []))];
  const names = namesFormatter.format(routines.map(({ name }) => name));
  const verb = routines.length === 1 ? 'starts' : 'start';
  return `You approve what ${choicesFormatter.format(reviewed)} found before ${names} ${verb}`;
}

export function formatFlowSteps<T extends FlowRoutine>(flow: Flow<T>): string {
  return listFlowStages(flow)
    .map(stage =>
      match(stage)
        .with({ kind: 'approval' }, () => 'Your approval')
        .with({ kind: 'routines' }, ({ routines }) => routines.map(({ name }) => name).join(' + '))
        .exhaustive(),
    )
    .join(' → ');
}
