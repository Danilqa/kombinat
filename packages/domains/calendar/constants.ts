import { toApiError } from 'utils/response';

export const MAX_CALENDAR_DAYS = 32;

export const CALENDAR_RANGE_ERROR = toApiError(
  400,
  `from and to must be ISO dates spanning at most ${MAX_CALENDAR_DAYS} days`,
);

// How many of a routine's last runs estimate the length and the cost of its next one.
export const ESTIMATE_RUNS = 5;

// The share of the weekly limit used before the forecast trusts what a dollar of runs costs. Claude
// reports it in whole percents, so a smaller share would make the estimate jump.
export const MIN_FORECAST_USED_RATIO = 0.05;

export const MAX_FORECAST_WAITING_RUNS = 20;
