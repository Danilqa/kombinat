import type { RoutineSummary } from 'domains/routine/types';
import { getChainConditionLabel } from 'domains/routine/chain';
import { checkHasWebhookOrPoll } from 'domains/routine/utils';

const namesFormatter = new Intl.ListFormat('en', { type: 'conjunction' });
const choicesFormatter = new Intl.ListFormat('en', { type: 'disjunction' });

type FlowTriggerKind = 'schedule' | 'webhook' | 'manual';

export function getFlowTriggerKind(
  routine: Pick<RoutineSummary, 'schedule' | 'webhook' | 'poll'>,
): FlowTriggerKind {
  if (routine.schedule !== null) return 'schedule';
  return checkHasWebhookOrPoll(routine) ? 'webhook' : 'manual';
}

export function getRoutineNote(routine: RoutineSummary): string {
  if (routine.description.trim() !== '') return routine.description;
  if (routine.startsAfter === null || routine.startsWhen === null) return routine.scheduleHuman;
  return `Starts ${getChainConditionLabel(routine.startsWhen, routine.startsAfter, routine.approval)}`;
}

export function getApprovalNote(routines: RoutineSummary[]): string {
  const reviewed = [...new Set(routines.flatMap(({ startsAfter }) => startsAfter ?? []))];
  const verb = routines.length === 1 ? 'starts' : 'start';
  return `You approve what ${choicesFormatter.format(reviewed)} found before ${namesFormatter.format(routines.map(({ name }) => name))} ${verb}`;
}
