import { useRef, useState } from 'react';
import { match } from 'ts-pattern';
import { Text, VStack } from 'design-system/primitives';
import { checkIsOpenApproval } from 'domains/approval/labels';
import type { Approval, ApprovalDecision } from 'domains/approval/types';
import { useTransitionMutation } from '@web-app/hooks';
import { useDecideApproval } from '../../queries';
import { ApprovalOpen } from './approval-open';
import { ApprovalOutcome } from './approval-outcome';
import { getApprovalTitle } from './approval-title';

function getDecisionAnnouncement(decision: ApprovalDecision, approval: Approval): string {
  return match(decision)
    .with('approve', () => 'Approved.')
    .with('decline', () => 'Declined.')
    .with('ask_changes', () => `Sent your note to ${approval.reviewedRun.routine}.`)
    .exhaustive();
}

interface ApprovalItemProps {
  approval: Approval;
  isNextRoutineEnabled: boolean;
  hasSiblings: boolean;
}

export function ApprovalItem({ approval, isNextRoutineEnabled, hasSiblings }: ApprovalItemProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const { mutate, error, pendingVariables } = useTransitionMutation(useDecideApproval());
  const title = getApprovalTitle(approval);

  function decide(decision: ApprovalDecision) {
    mutate(
      { id: approval.id, decision, note },
      {
        onSuccess: () => {
          setNote('');
          setAnnouncement(getDecisionAnnouncement(decision, approval));
          ref.current?.focus();
        },
      },
    );
  }

  return (
    <VStack ref={ref} tabIndex={-1} focusRing="hidden" gap="2.5" className="min-w-0">
      {error && (
        <Text role="alert" as="p" variant="body-sm" tone="negative">
          {error.message}
        </Text>
      )}
      {checkIsOpenApproval(approval) ? (
        <ApprovalOpen
          approval={approval}
          title={title}
          hasSiblings={hasSiblings}
          isNextRoutineEnabled={isNextRoutineEnabled}
          note={note}
          pendingDecision={pendingVariables?.decision ?? null}
          onNoteChange={setNote}
          onDecide={decide}
        />
      ) : (
        <ApprovalOutcome approval={approval} reviewedTitle={hasSiblings ? title : null} />
      )}
      <Text role="status" className="sr-only">
        {approval.replyError === null ? announcement : ''}
      </Text>
    </VStack>
  );
}
