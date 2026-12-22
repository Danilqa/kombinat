import { EmptyState, ErrorState, LoadingState } from 'design-system';
import { Box, VStack } from 'design-system/primitives';

interface InboxStatesProps {
  error: Error | null;
  markReadError: Error | null;
  isPending: boolean;
  isLoaded: boolean;
  count: number;
  isLoadingApprovals: boolean;
}

export function InboxStates({
  error,
  markReadError,
  isPending,
  isLoaded,
  count,
  isLoadingApprovals,
}: InboxStatesProps) {
  return (
    <>
      <Box className="px-4 pt-4 empty:hidden">
        {error && <ErrorState message={error.message} />}
        {markReadError && <ErrorState message={markReadError.message} />}
      </Box>
      <VStack justify="center" className="min-h-full px-8 empty:hidden">
        {isPending && <LoadingState />}
        {isLoaded && count === 0 && !isLoadingApprovals && (
          <EmptyState>You are all caught up. New runs show up here when they finish.</EmptyState>
        )}
      </VStack>
    </>
  );
}
