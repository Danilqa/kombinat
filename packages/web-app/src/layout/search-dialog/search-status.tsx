import { Command } from 'design-system';
import { Text } from 'design-system/primitives';

interface SearchStatusProps {
  search: string;
  error: Error | null;
  startError: Error | null;
  isLoadingRuns: boolean;
  hasFoundRuns: boolean;
}

export function SearchStatus({
  search,
  error,
  startError,
  isLoadingRuns,
  hasFoundRuns,
}: SearchStatusProps) {
  const shownError = error ?? startError;
  return (
    <>
      {shownError && (
        <Text role="alert" as="p" variant="body" tone="negative" className="m-1.5 px-2.5 py-2">
          {shownError.message}
        </Text>
      )}
      {isLoadingRuns ? (
        !hasFoundRuns && <Command.Loading>Searching runs…</Command.Loading>
      ) : (
        <Command.Empty>No results for “{search}”</Command.Empty>
      )}
    </>
  );
}
