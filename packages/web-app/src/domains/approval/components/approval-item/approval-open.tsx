import { Link } from 'react-router';
import { match } from 'ts-pattern';
import { RelativeTime } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import { getApprovalState } from 'domains/approval/labels';
import type { Approval, ApprovalDecision } from 'domains/approval/types';
import { getRunPath } from '@web-app/paths';
import { ApprovalDecisionForm } from './approval-decision-form';
import { ApprovalResult } from './approval-result';
import { ApprovalRevising } from './approval-revising';

interface ApprovalOpenProps {
  hasSiblings: boolean;
  approval: Approval;
  title: string;
  isNextRoutineEnabled: boolean;
  note: string;
  pendingDecision: ApprovalDecision | null;
  onNoteChange: (note: string) => void;
  onDecide: (decision: ApprovalDecision) => void;
}

interface ApprovalOpenStateProps extends ApprovalOpenProps {}

function ApprovalOpenState(props: ApprovalOpenStateProps) {
  const { approval, isNextRoutineEnabled } = props;
  return match(getApprovalState(approval))
    .with('waiting', () => <ApprovalDecisionForm {...props} />)
    .with('revising', () => (
      <ApprovalRevising
        approval={approval}
        title={props.title}
        isPending={props.pendingDecision !== null}
        onDecide={props.onDecide}
      />
    ))
    .with('starting', () => (
      <Text as="p" variant="body-sm" tone="muted">
        Approved. {approval.nextRoutine}{' '}
        {isNextRoutineEnabled ? 'starts when it is free.' : 'starts once it is turned on.'}
      </Text>
    ))
    .with('approved', 'declined', () => null)
    .exhaustive();
}

export function ApprovalOpen(props: ApprovalOpenProps) {
  const { approval } = props;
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
              {props.hasSiblings && <Text className="sr-only"> “{props.title}”</Text>}
            </Link>
          </Text>
        )}
        <Text variant="body-sm" tone="muted" className="shrink-0">
          <RelativeTime iso={approval.run?.endedAt ?? approval.requestedAt} />
        </Text>
      </HStack>
      {approval.replyError !== null && (
        <Box role="alert" surface="negative-soft" radius="lg" className="px-3 py-2">
          <Text as="p" variant="body-sm" weight="medium" tone="negative">
            {approval.reviewedRun.routine} could not revise the result: {approval.replyError}
          </Text>
          <Text as="p" variant="body-sm" tone="negative">
            The result below is unchanged.
          </Text>
        </Box>
      )}
      <ApprovalResult result={approval.result} />
      {lastFeedback !== undefined && (
        <Text as="p" variant="body-sm" tone="muted" className="line-clamp-2 wrap-break-word">
          You asked: {lastFeedback.text}
        </Text>
      )}
      <ApprovalOpenState {...props} />
    </VStack>
  );
}
