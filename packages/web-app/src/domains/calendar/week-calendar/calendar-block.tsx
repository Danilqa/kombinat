import { Link } from 'react-router';
import { match } from 'ts-pattern';
import { Icon, cn } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import type { CalendarEntry } from 'domains/calendar/types';
import { getCalendarEntryTitle } from 'domains/calendar/utils';
import { getRunStatusLabel } from 'domains/run/status';
import { formatClock } from 'utils/date-time';
import { getRoutinePath, getRunPath } from '@web-app/paths';
import { getBlockStyle, getBlockVariant } from './block-styles';
import { formatTimeRange, getLengthForMinutes, type PositionedEntry } from './calendar-layout';

const MIN_TIME_LABEL_MINUTES = 45;

function getEntryHref(entry: CalendarEntry): string {
  return match(entry)
    .with({ kind: 'run' }, run => getRunPath(run.routine, run.runId))
    .with({ kind: 'planned' }, planned => getRoutinePath(planned.routine))
    .exhaustive();
}

function getEntryStatusLabel(entry: CalendarEntry): string {
  return match(entry)
    .with({ kind: 'run' }, run => getRunStatusLabel(run.status))
    .with({ kind: 'planned' }, () => 'Planned')
    .exhaustive();
}

interface CalendarBlockProps {
  positioned: PositionedEntry<CalendarEntry>;
  overlapLabel: string | null;
  isDetailed: boolean;
}

export function CalendarBlock({ positioned, overlapLabel, isDetailed }: CalendarBlockProps) {
  const { entry, top, height, left, width } = positioned;
  const style = getBlockStyle(getBlockVariant(entry));
  const hasTimeLabel = isDetailed || height >= MIN_TIME_LABEL_MINUTES;
  const title = getCalendarEntryTitle(entry, overlapLabel);
  return (
    <VStack
      asChild
      radius="sm"
      tone="fg"
      {...style.look}
      className={cn(
        '@container absolute z-raised overflow-hidden px-1.5 py-0.5 transition-[filter,border-color] hover:z-sticky focus-visible:z-header max-sm:py-1',
        !hasTimeLabel && 'justify-center',
        isDetailed && 'flex-wrap gap-x-2',
        style.className,
      )}
    >
      <Link
        to={getEntryHref(entry)}
        title={title}
        aria-label={title}

        style={{
          top: getLengthForMinutes(top),
          height: getLengthForMinutes(height),
          left: `calc(${left * 100}% + 1px)`,
          width: `calc(${width * 100}% - 2px)`,
        }}
      >
        <HStack
          as="span"
          variant="body-sm"
          leading="tight"
          weight="medium"
          gap="1"
          className={cn(
            '@container relative w-full min-w-0',
            isDetailed ? 'items-start' : 'items-center',
            overlapLabel && 'pr-2.5',
          )}
        >
          {style.icon && (
            <Icon
              icon={style.icon.component}
              size="2xs"
              tone={style.icon.tone}
              spin={style.isIconSpinning ? 'slow' : 'none'}
              className={cn('shrink-0', isDetailed && 'mt-0.75')}
            />
          )}
          <Text
            className={cn(
              isDetailed ? 'line-clamp-2 wrap-break-word' : 'truncate',
              style.icon ? 'narrower-than-icon-title:hidden' : 'narrower-than-title:hidden',
            )}
          >
            {entry.routine}
          </Text>
          {overlapLabel && (
            <Box
              aria-hidden="true"
              as="span"
              radius="full"
              surface="surface"
              shadow="outline-negative"
              className="absolute top-1/2 -right-0.75 size-1.5 -translate-y-1/2"
            />
          )}
        </HStack>
        {isDetailed && (
          <>
            <Text
              variant="caption"
              leading="tight"
              weight="normal"
              tone="secondary"
              isNumeric
              className="w-full truncate"
            >
              {formatTimeRange(entry)}
            </Text>
            <Text
              variant="caption"
              leading="tight"
              weight="normal"
              tone="secondary"
              className="w-full truncate"
            >
              {getEntryStatusLabel(entry)}
            </Text>
          </>
        )}
        {hasTimeLabel && !isDetailed && (
          <Text
            variant="caption"
            leading="tight"
            weight="normal"
            tone="secondary"
            isNumeric
            className="truncate narrower-than-time:hidden"
          >
            {formatClock(new Date(entry.start))}
          </Text>
        )}
      </Link>
    </VStack>
  );
}
