import { toApiError } from 'utils/response';

export const INSIGHTS_PERIODS = [7, 30] as const;

export const INSIGHTS_PERIOD_ERROR = toApiError(
  400,
  `days must be one of ${INSIGHTS_PERIODS.join(', ')}`,
);
