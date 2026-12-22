import { Grid } from 'design-system/primitives';
import type { PlanEstimate } from 'domains/calendar/types';
import { TopRoutines } from './top-routines';
import { WaitingRuns } from './waiting-runs';

interface EstimateBreakdownProps {
  estimate: PlanEstimate;
}

export function EstimateBreakdown({ estimate }: EstimateBreakdownProps) {
  const hasWaitingRuns = estimate.waitingRunCount > 0;
  const hasRoutines = estimate.routines.length > 0;
  if (!hasWaitingRuns && !hasRoutines) return null;
  return (
    <Grid gapX="8" gapY="5" className="md:grid-cols-2">
      {hasWaitingRuns && <WaitingRuns estimate={estimate} />}
      {hasRoutines && <TopRoutines routines={estimate.routines} />}
    </Grid>
  );
}
