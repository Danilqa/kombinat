import { isMatching } from 'ts-pattern';
import { RelativeTime } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import type { Approval } from 'domains/approval/types';

function formatTimes(count: number): string {
  return count === 1 ? 'once' : `${count} times`;
}

interface ApprovalOutcomeProps {
  approval: Approval;
}

export function ApprovalOutcome({ approval }: ApprovalOutcomeProps) {
  const isApproved = isMatching('approved', approval.status);
  return (
    <VStack gap="2" className="min-w-0">
      <HStack align="baseline" gap="2" className="min-w-0">
        <Text variant="body" weight="medium" tone={isApproved ? 'positive' : 'secondary'}>
          {isApproved ? 'Approved' : 'Declined'}
        </Text>
        {approval.decidedAt !== null && (
          <Text variant="body-sm" tone="muted">
            <RelativeTime iso={approval.decidedAt} />
          </Text>
        )}
      </HStack>
      {approval.note !== null && (
        <Box
          as="p"
          borderSide="left"
          border="strong"
          variant="body-sm"
          tone="muted"
          className="pl-3 wrap-break-word whitespace-pre-wrap"
        >
          {approval.note}
        </Box>
      )}
      {approval.feedback.length > 0 && (
        <Text as="p" variant="body-sm" tone="muted">
          You asked for changes {formatTimes(approval.feedback.length)}
        </Text>
      )}
    </VStack>
  );
}
