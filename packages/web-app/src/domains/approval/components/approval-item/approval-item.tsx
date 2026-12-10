import { Link } from 'react-router';
import { match } from 'ts-pattern';
import { RelativeTime } from 'design-system';
import { HStack, Text, VStack } from 'design-system/primitives';
import { getApprovalState } from 'domains/approval/labels';
import type { Approval } from 'domains/approval/types';
import { getRunPath } from '@web-app/paths';
import { ApprovalDecisionForm } from './approval-decision-form';
import { ApprovalResult } from './approval-result';
import { ApprovalRevising } from './approval-revising';

interface ApprovalItemProps {
  approval: Approval;
  isNextRoutineEnabled: boolean;
}

interface ApprovalStateProps {
  approval: Approval;
  isNextRoutineEnabled: boolean;
}

function ApprovalState({ approval, isNextRoutineEnabled }: ApprovalStateProps) {
  return match(getApprovalState(approval))
    .with('waiting', () => (
      <ApprovalDecisionForm approval={approval} isNextRoutineEnabled={isNextRoutineEnabled} />
    ))
    .with('revising', () => <ApprovalRevising approval={approval} />)
    .with('starting', () => (
      <Text as="p" variant="body-sm" tone="muted">
        Approved. {approval.nextRoutine}{' '}
        {isNextRoutineEnabled ? 'starts when it is free.' : 'starts once it is turned on.'}
      </Text>
    ))
    .with('approved', 'declined', () => null)
    .exhaustive();
}

export function ApprovalItem({ approval, isNextRoutineEnabled }: ApprovalItemProps) {
  const { routine, id } = approval.reviewedRun;
  const lastFeedback = approval.feedback.at(-1);
  return (
    <VStack gap="2.5" className="min-w-0">
      <HStack align="baseline" justify="between" gap="3" className="min-w-0">
        {approval.run === null ? (
          <Text variant="body" weight="medium" tone="fg" className="truncate">
            {routine}
          </Text>
        ) : (
          <Text asChild variant="body" weight="medium" tone="fg" hasHoverUnderline>
            <Link to={getRunPath(routine, id)} className="truncate">
              {routine}
            </Link>
          </Text>
        )}
        <Text variant="body-sm" tone="muted" className="shrink-0">
          <RelativeTime iso={approval.run?.endedAt ?? approval.requestedAt} />
        </Text>
      </HStack>
      <ApprovalResult result={approval.result} />
      {lastFeedback !== undefined && (
        <Text as="p" variant="body-sm" tone="muted" className="line-clamp-2 wrap-break-word">
          You asked: {lastFeedback.text}
        </Text>
      )}
      <ApprovalState approval={approval} isNextRoutineEnabled={isNextRoutineEnabled} />
    </VStack>
  );
}
