import { Link } from 'react-router';
import { isMatching, match } from 'ts-pattern';
import { Cascade, type CascadeVariant } from 'design-system';
import { formatCalendarLength, getCalendarEntryState } from 'domains/calendar/labels';
import type { CalendarEntry } from 'domains/calendar/types';
import { getCalendarEntryTitle } from 'domains/calendar/utils';
import { MINUTE_MS, formatClock } from 'utils/date-time';
import { getRoutinePath, getRunPath } from '@web-app/paths';
import { getBlockStyle, getBlockVariant } from './block-styles';
import type { PlacedItem } from './calendar-layout';
import { checkIsInProgress } from './in-progress';

function getEntryHref(entry: CalendarEntry): string {
  return match(entry)
    .with({ kind: 'run' }, run => getRunPath(run.routine, run.runId))
    .with({ kind: 'planned' }, planned => getRoutinePath(planned.routine))
    .exhaustive();
}

interface BlockTitleProps {
  item: PlacedItem<CalendarEntry>;
  variant: CascadeVariant;
  now: Date;
  isMarked: boolean;
}

function BlockTitle({ item, variant, now, isMarked }: BlockTitleProps) {
  const { entry, isCarriedOver } = item;
  const start = new Date(entry.start);
  const isRunning = isMatching({ kind: 'run', status: 'running' }, entry);
  const end = checkIsInProgress(entry) ? now : new Date(entry.end);
  const style = getBlockStyle(getBlockVariant(entry));
  const clock = formatClock(start);
  const state = getCalendarEntryState(entry, now);
  return (
    <Cascade.Title
      name={entry.routine}
      time={isCarriedOver ? `←${clock}` : clock}
      prefix={`:${clock.slice(3)}`}
      duration={
        isRunning ? null : formatCalendarLength((end.getTime() - start.getTime()) / MINUTE_MS)
      }
      note={
        isMatching({ variant: 'touch', kind: 'planned' }, { variant, kind: entry.kind })
          ? null
          : state
      }
      icon={
        style.icon && {
          component: style.icon.component,
          tone: style.icon.tone,
          isSpinning: isRunning,
        }
      }
      isMarked={isMarked}
    />
  );
}

interface CalendarBlockProps {
  item: PlacedItem<CalendarEntry>;
  column: number;
  variant: CascadeVariant;
  now: Date;
  overlapLabel: string | null;
}

export function CalendarBlock({ item, column, variant, now, overlapLabel }: CalendarBlockProps) {
  const { entry, depth, titleLine, endLine, sizerEndLine } = item;
  const style = getBlockStyle(getBlockVariant(entry));
  const title = getCalendarEntryTitle(entry, overlapLabel);
  const content = (
    <BlockTitle item={item} variant={variant} now={now} isMarked={overlapLabel !== null} />
  );
  return (
    <>
      <Cascade.Block
        asChild
        lines={[titleLine, endLine]}
        column={column}
        depth={depth}
        tone={style.tone}
        isPulsing={style.isPulsing}
      >
        <Link to={getEntryHref(entry)} title={title} aria-label={title}>
          {content}
        </Link>
      </Cascade.Block>
      {sizerEndLine !== null && (
        <Cascade.Sizer
          lines={[titleLine, sizerEndLine]}
          column={column}
          depth={depth}
          tone={style.tone}
        >
          {content}
        </Cascade.Sizer>
      )}
    </>
  );
}
