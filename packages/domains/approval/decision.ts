import { match } from 'ts-pattern';

import { parseJson } from 'utils/json';
import { toApiError, type ApiError } from 'utils/response';

import type { RoutineName } from '../routine/ids';
import { checkCanContinueRun, getNoSessionError } from '../run/messages';
import { checkIsRunActive } from '../run/status';
import type { RunRecord } from '../run/types';
import { checkIsWaiting } from './records';
import { APPROVAL_ROUTES } from './routes';
import type { ApprovalDecisionPlan, ApprovalRecord } from './types';

type ReviewedRun = Pick<RunRecord, 'agent' | 'status' | 'replyPid' | 'resumeCommand'>;

export interface ApprovalDecisionFacts {
  approval: Pick<ApprovalRecord, 'status' | 'nextRoutine' | 'reviewedRun'>;
  run: ReviewedRun | null;
  isNextRoutineEnabled: boolean;
  checkIsReviewedRoutineRunning: () => boolean;
}

export function buildChangesMessage(nextRoutine: RoutineName, note: string): string {
  return `A person reviewed your result before it goes on to ${nextRoutine} and asked for changes:\n\n${note}\n\nMake the changes, then give your whole result again, since ${nextRoutine} gets only your last answer.`;
}

function toNote(note: string): string | null {
  return note === '' ? null : note;
}

export function decideApproval(
  body: string,
  facts: ApprovalDecisionFacts,
): ApiError | ApprovalDecisionPlan {
  const request = APPROVAL_ROUTES.decideApproval.body.safeParse(parseJson(body));
  if (!request.success) {
    return toApiError(400, 'The decision must be approve, ask_changes or decline');
  }
  const { approval, run } = facts;
  const { decision, note } = request.data;
  if (!checkIsWaiting(approval)) return toApiError(409, 'This approval is already decided');
  const reviewedRoutine = approval.reviewedRun.routine;
  return match(decision)
    .with('decline', (): ApprovalDecisionPlan => ({ decision: 'decline', note: toNote(note) }))
    .with('approve', (): ApiError | ApprovalDecisionPlan => {
      if (run === null) return toApiError(409, `The run of ${reviewedRoutine} was deleted`);
      if (checkIsRunActive(run)) {
        return toApiError(409, `${reviewedRoutine} is still working, approve once it is done`);
      }
      if (!facts.isNextRoutineEnabled) {
        return toApiError(409, `${approval.nextRoutine} is off, turn it on to approve`);
      }
      return { decision: 'approve', note: toNote(note) };
    })
    .with('ask_changes', (): ApiError | ApprovalDecisionPlan => {
      if (note === '') return toApiError(400, 'Say what to change');
      if (run === null) return toApiError(409, `The run of ${reviewedRoutine} was deleted`);
      if (checkIsRunActive(run)) {
        return toApiError(409, `${reviewedRoutine} is still working, ask once it is done`);
      }
      if (!checkCanContinueRun(run)) return getNoSessionError(run.agent);
      if (facts.checkIsReviewedRoutineRunning()) {
        return toApiError(409, `${reviewedRoutine} is running, ask once it is done`);
      }
      return {
        decision: 'ask_changes',
        note,
        message: buildChangesMessage(approval.nextRoutine, note),
      };
    })
    .exhaustive();
}
