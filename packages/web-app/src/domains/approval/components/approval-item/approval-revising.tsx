import { Button } from 'design-system';
import { HStack, Text, VStack } from 'design-system/primitives';
import type { Approval, ApprovalDecision } from 'domains/approval/types';
import { RunStatusBadge } from '@web-app/domains/run/components';

interface ApprovalRevisingProps {
  approval: Approval;
  title: string;
  isPending: boolean;
  onDecide: (decision: ApprovalDecision) => void;
}

export function ApprovalRevising({ approval, title, isPending, onDecide }: ApprovalRevisingProps) {
  return (
    <VStack gap="1.5" className="min-w-0">
      <HStack align="center" gap="2" className="min-w-0">
        {approval.run !== null && <RunStatusBadge run={approval.run} />}
        <Text variant="body-sm" tone="secondary" className="min-w-0">
          {approval.reviewedRun.routine} is working on your feedback
        </Text>
      </HStack>
      <Button
        type="button"
        variant="tertiary"
        size="small"
        phoneSize="large"
        aria-disabled={isPending || undefined}
        className="-ml-3 self-start"
        isPending={isPending}
        pendingLabel={
          <>
            Declining…<Text className="sr-only"> “{title}”</Text>
          </>
        }
        onClick={() => onDecide('decline')}
      >
        Decline<Text className="sr-only"> “{title}”</Text>
      </Button>
    </VStack>
  );
}
