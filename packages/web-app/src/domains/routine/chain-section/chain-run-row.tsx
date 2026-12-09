import { Text, HStack } from 'design-system/primitives';
import type { ChainLink } from 'domains/routine/types';
import { RunRow } from '@web-app/domains/run/components';

interface ChainRunRowProps {
  link: ChainLink;
}

export function ChainRunRow({ link }: ChainRunRowProps) {
  const run = link.lastRun;
  if (run === null) {
    return (
      <HStack as="li" align="center" gap="2" className="min-w-0 px-4 py-3">
        <Text variant="body" weight="medium" tone="fg" className="truncate">
          {link.name}
        </Text>
        <Text variant="body-sm" tone="muted" className="ml-auto shrink-0 pl-2">
          No runs yet
        </Text>
      </HStack>
    );
  }
  return <RunRow run={run} />;
}
