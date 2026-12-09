import { Link } from 'react-router';
import { RelativeTime, StatusDot, type StatusDotTone } from 'design-system';
import { HStack, Text, Box, VStack } from 'design-system/primitives';
import { getInboxRunSummary } from 'domains/inbox/utils';
import type { RunRecord } from 'domains/run/types';
import { getRunPath } from '@web-app/paths';
import { BlockedBadge } from '../blocked-badge';
import { RunStatusBadge } from '../run-status-badge';

interface RunRowProps {
  run: RunRecord;
  dotTone?: StatusDotTone;
  hasStatusBadge?: boolean;
  hasBlockedBadge?: boolean;
}

export function RunRow({
  run,
  dotTone,
  hasStatusBadge = true,
  hasBlockedBadge = false,
}: RunRowProps) {
  const summary = getInboxRunSummary(run);
  const blockedCount = hasBlockedBadge ? run.blockedActions.length : 0;
  return (
    <Box as="li">
      <HStack
        asChild
        hoverSurface="hover"
        focusSurface="hover"
        gap="3"
        className="px-4 py-3 transition-colors"
      >
        <Link to={getRunPath(run.routine, run.id)}>
          {dotTone && (
            <HStack
              aria-hidden="true"
              as="span"
              variant="body"
              align="center"
              className="h-lh shrink-0"
            >
              <StatusDot tone={dotTone} />
            </HStack>
          )}
          <VStack as="span" gap="0.5" className="min-w-0 flex-1">
            <HStack as="span" align="center" gap="2" className="min-w-0">
              <Text variant="body" weight="medium" tone="fg" className="truncate">
                {run.routine}
              </Text>
              {hasStatusBadge && <RunStatusBadge run={run} />}
              {blockedCount > 0 && <BlockedBadge count={blockedCount} className="max-sm:hidden" />}
              <Text variant="body-sm" tone="muted" className="ml-auto shrink-0 pl-2">
                <RelativeTime iso={run.endedAt ?? run.startedAt} />
              </Text>
            </HStack>
            {/* A phone has no room for a second badge beside the routine and its status. */}
            {(summary || blockedCount > 0) && (
              <HStack as="span" align="center" gap="2" className="min-w-0">
                {blockedCount > 0 && <BlockedBadge count={blockedCount} className="sm:hidden" />}
                {summary && (
                  <Text variant="body-sm" tone="secondary" className="truncate" title={summary}>
                    {summary}
                  </Text>
                )}
              </HStack>
            )}
          </VStack>
        </Link>
      </HStack>
    </Box>
  );
}
