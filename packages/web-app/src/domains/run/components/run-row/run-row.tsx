import { Link } from 'react-router';
import { RelativeTime, StatusDot, cn, type StatusDotTone } from 'design-system';
import { Box, Grid, HStack, Text } from 'design-system/primitives';
import { getRunSummary } from 'domains/run/outcome';
import type { RunRecord } from 'domains/run/types';
import { getRunPath } from '@web-app/paths';
import { BlockedBadge } from '../blocked-badge';
import { RunStatusBadge } from '../run-status-badge';

interface RunRowProps {
  run: RunRecord;
  dotTone?: StatusDotTone;
  hasStatusBadge?: boolean;
  hasBlockedBadge?: boolean;
  isNarrow?: boolean;
  onClick?: () => void;
}

export function RunRow({
  run,
  dotTone,
  hasStatusBadge = true,
  hasBlockedBadge = false,
  isNarrow = false,
  onClick,
}: RunRowProps) {
  const summary = getRunSummary(run);
  const blockedCount = hasBlockedBadge ? run.blockedActions.length : 0;
  return (
    <Box as="li">
      <Grid
        asChild
        hoverSurface="hover"
        focusSurface="hover"
        gapX="3"
        gapY="0.5"
        align="center"
        className={cn(
          'px-4 py-3 transition-colors',
          dotTone ? 'grid-cols-fit-fill' : 'grid-cols-1',
        )}
      >
        <Link to={getRunPath(run.routine, run.id)} onClick={onClick}>
          {dotTone && <StatusDot aria-hidden="true" tone={dotTone} isLowercaseAligned />}
          <HStack as="span" align="center" gap="2" className="min-w-0">
            <Text variant="body" weight="medium" tone="fg" className="truncate">
              {run.routine}
            </Text>
            {hasStatusBadge && <RunStatusBadge run={run} isSubtle={dotTone !== undefined} />}
            {blockedCount > 0 && !isNarrow && (
              <BlockedBadge count={blockedCount} className="max-sm:hidden" />
            )}
            <Text variant="body-sm" tone="muted" className="ml-auto shrink-0 pl-2">
              <RelativeTime iso={run.endedAt ?? run.startedAt} />
            </Text>
          </HStack>
          {/* A phone has no room for a second badge beside the routine and its status. */}
          {(summary || blockedCount > 0) && (
            <HStack
              as="span"
              align="center"
              gap="2"
              className={cn('min-w-0', dotTone && 'col-start-2')}
            >
              {blockedCount > 0 && (
                <BlockedBadge count={blockedCount} className={cn(!isNarrow && 'sm:hidden')} />
              )}
              {summary && (
                <Text variant="body-sm" tone="secondary" className="truncate" title={summary}>
                  {summary}
                </Text>
              )}
            </HStack>
          )}
        </Link>
      </Grid>
    </Box>
  );
}
