import { Link } from 'react-router';
import { StatusDot, cn, type StatusDotTone } from 'design-system';
import { Box, Grid } from 'design-system/primitives';
import { getRunSummary } from 'domains/run/outcome';
import type { RunRecord } from 'domains/run/types';
import { getRunPath } from '@web-app/paths';
import { RunRowSummary } from './run-row-summary';
import { RunRowTitle } from './run-row-title';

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
  const hasDot = dotTone !== undefined;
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
          <RunRowTitle
            run={run}
            hasStatusBadge={hasStatusBadge}
            hasDot={hasDot}
            blockedCount={blockedCount}
            isNarrow={isNarrow}
          />
          {/* A phone has no room for a second badge beside the routine and its status. */}
          <RunRowSummary
            summary={summary}
            blockedCount={blockedCount}
            hasDot={hasDot}
            isNarrow={isNarrow}
          />
        </Link>
      </Grid>
    </Box>
  );
}
