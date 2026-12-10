import { Loader } from 'lucide-react';
import { Button, Icon, InlineError } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import type { Approval } from 'domains/approval/types';
import { RunStatusBadge } from '@web-app/domains/run/components';
import { useDecideApproval } from '../../queries';

interface ApprovalRevisingProps {
  approval: Approval;
}

function doNothing() {}

export function ApprovalRevising({ approval }: ApprovalRevisingProps) {
  const { mutate, isPending, error } = useDecideApproval(doNothing);

  function decline() {
    if (!isPending) mutate({ id: approval.id, decision: 'decline', note: '' });
  }

  return (
    <VStack gap="1.5" className="min-w-0">
      <HStack align="center" gap="2" className="min-w-0">
        {approval.run !== null && <RunStatusBadge run={approval.run} />}
        <Text variant="body-sm" tone="secondary" className="min-w-0">
          {approval.reviewedRun.routine} is working on your feedback
        </Text>
      </HStack>
      <HStack isWrapping align="center" gapX="2" gapY="1" className="min-w-0">
        <Button
          type="button"
          variant="tertiary"
          size="small"
          phoneSize="large"
          aria-disabled={isPending || undefined}
          className="-ml-3"
          onClick={decline}
        >
          {isPending && <Icon icon={Loader} size="sm" spin="regular" />}
          Decline
        </Button>
        {error && (
          <Box className="min-w-0">
            <InlineError message={error.message} />
          </Box>
        )}
      </HStack>
    </VStack>
  );
}
