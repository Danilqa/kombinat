import { Box, Text } from 'design-system/primitives';
import { ESTIMATE_RUNS } from 'domains/calendar/constants';
import type { PlanEstimate } from 'domains/calendar/types';
import { formatCount } from 'utils/number-format';

interface EstimateNotesProps {
  estimate: PlanEstimate;
}

export function EstimateNotes({ estimate }: EstimateNotesProps) {
  return (
    <Box
      borderSide="top"
      border="default"
      variant="body-sm"
      tone="muted"
      className="space-y-1 pt-3"
    >
      <Text as="p">
        Estimated from each routine’s last {ESTIMATE_RUNS} runs and what this week’s runs used so
        far. Your own Claude sessions count too.
      </Text>
      {estimate.unestimatedRuns > 0 && (
        <Text as="p">
          {formatCount(estimate.unestimatedRuns, 'planned run')} of routines without past runs
          {estimate.unestimatedRuns === 1 ? ' isn’t' : ' aren’t'} counted.
        </Text>
      )}
      {estimate.waitingRunCount > 0 && (
        <Text as="p">
          To stay under the limit, move a run, pick a smaller model or use another account.
        </Text>
      )}
    </Box>
  );
}
