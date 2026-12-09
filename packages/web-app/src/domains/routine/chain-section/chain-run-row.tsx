import { Link } from 'react-router';
import { RelativeTime } from 'design-system';
import { Text, VStack, HStack, Box } from 'design-system/primitives';
import { getInboxRunSummary } from 'domains/inbox/utils';
import type { ChainLink } from 'domains/routine/types';
import { RunStatusBadge } from '@web-app/domains/run/components';
import { getRunPath } from '@web-app/paths';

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
  const summary = getInboxRunSummary(run);
  return (
    <Box as="li">
      <VStack
        asChild
        hoverSurface="hover"
        focusSurface="hover"
        gap="0.5"
        className="min-w-0 px-4 py-3 transition-colors"
      >
        <Link to={getRunPath(run.routine, run.id)}>
          <HStack as="span" align="center" gap="2" className="min-w-0">
            <Text variant="body" weight="medium" tone="fg" className="truncate">
              {link.name}
            </Text>
            <RunStatusBadge run={run} />
            <Text variant="body-sm" tone="muted" className="ml-auto shrink-0 pl-2">
              <RelativeTime iso={run.endedAt ?? run.startedAt} />
            </Text>
          </HStack>
          {summary && (
            <Text variant="body-sm" tone="secondary" className="truncate" title={summary}>
              {summary}
            </Text>
          )}
        </Link>
      </VStack>
    </Box>
  );
}
