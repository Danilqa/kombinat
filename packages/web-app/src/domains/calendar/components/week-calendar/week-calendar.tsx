import { useState } from 'react';
import { match } from 'ts-pattern';
import {
  ErrorState,
  useIsPhone,
  useNow,
  useStoredBoolean,
  type CascadeVariant,
} from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import type { CalendarEntry } from 'domains/calendar/types';
import { countOverlapPairs } from 'domains/calendar/utils';
import {
  MINUTE_MS,
  addDays,
  checkIsSameDay,
  getDayStart,
  getWeekdayIndex,
  getWeekStart,
} from 'utils/date-time';
import { useCalendarWeek } from '../../queries';
import {
  VIEW_DAYS,
  countViewSteps,
  getViewDays,
  getViewStart,
  type CalendarView,
} from './calendar-layout';
import { CalendarLegend } from './calendar-legend';
import { CalendarPanel } from './calendar-panel';
import { DayPicker } from './day-picker';
import { useSwipePanels, type StepDirection } from './use-swipe-panels';
import { CalendarToolbar } from './calendar-toolbar';
import { DayHeaderTrack } from './day-header-track';
import { useCalendarShortcuts } from './use-calendar-shortcuts';

const NOW_TICK_MS = MINUTE_MS;
const HIGHLIGHT_OVERLAPS_KEY = 'kombinat:calendar:highlight-overlaps';
const DAY_VIEW_KEY = 'kombinat:calendar:day-view';
const PHONE_PANEL_RADIUS = 3;

export function WeekCalendar() {
  const now = useNow(NOW_TICK_MS);
  const isPhone = useIsPhone();
  const [selectedDay, setSelectedDay] = useState(() => getDayStart(new Date()));
  const [isHighlightingOverlaps, setIsHighlightingOverlaps] = useStoredBoolean(
    HIGHLIGHT_OVERLAPS_KEY,
    false,
  );
  const [isDayView, setIsDayView] = useStoredBoolean(DAY_VIEW_KEY, true);
  const view: CalendarView = isPhone || isDayView ? 'day' : 'week';
  const variant: CascadeVariant = match({ isPhone, view })
    .with({ isPhone: true }, () => 'touch' as const)
    .with({ view: 'day' }, () => 'wide' as const)
    .otherwise(() => 'compact' as const);
  const headingView: CalendarView = isPhone ? 'week' : view;
  const weekStart = getWeekStart(selectedDay);
  const stepDays = VIEW_DAYS[view];
  const panelRadius = isPhone ? PHONE_PANEL_RADIUS : 1;
  const previousWeek = useCalendarWeek(addDays(weekStart, -7));
  const currentWeek = useCalendarWeek(weekStart, { isPolling: true });
  const nextWeek = useCalendarWeek(addDays(weekStart, 7));
  const entries = currentWeek.data ?? [];
  const overlapCount = countOverlapPairs(entries);
  const panelAnchors = Array.from({ length: panelRadius * 2 + 1 }, (_, index) =>
    addDays(selectedDay, (index - panelRadius) * stepDays),
  );

  const getWeekEntries = (day: Date): CalendarEntry[] => {
    const offset = countViewSteps(weekStart, day, 'week');
    const week = match(offset)
      .with(-1, () => previousWeek)
      .with(1, () => nextWeek)
      .otherwise(() => currentWeek);
    return week.data ?? [];
  };

  const { scrollerRef, headerTrackRef, preview, slide } = useSwipePanels(
    `${selectedDay.toISOString()}:${stepDays}`,
    panelRadius,
    steps => setSelectedDay(day => addDays(day, steps * stepDays)),
  );
  const visibleDay = addDays(selectedDay, preview * stepDays);
  const visibleWeekStart = getWeekStart(visibleDay);
  const visiblePeriodStart = getViewStart(visibleDay, headingView);
  const isShowingToday = checkIsSameDay(visiblePeriodStart, getViewStart(now, headingView));

  const showAdjacentPeriod = (direction: StepDirection) => {
    if (isPhone) setSelectedDay(day => addDays(day, direction * 7));
    else slide(direction);
  };

  const showToday = (behavior?: ScrollBehavior) => {
    const today = getDayStart(new Date());
    const steps = countViewSteps(selectedDay, today, view);
    if (steps === 1 || steps === -1) slide(steps, behavior);
    else setSelectedDay(today);
  };

  const showView = (next: CalendarView) => {
    if (isPhone) return;
    match(next)
      .with('day', () => {
        if (isDayView) return;
        setSelectedDay(getDayStart(new Date()));
        setIsDayView(true);
      })
      .with('week', () => setIsDayView(false))
      .exhaustive();
  };

  useCalendarShortcuts({ slide, showToday, showView });

  return (
    <>
      {currentWeek.error && <ErrorState message={currentWeek.error.message} />}
      <Text as="div" tone="fg" className="relative z-raised">
        <Box surface="page" className="sticky top-below-headers z-floating">
          <Box radius="top-xl" borderSide="x-top" border="default" surface="surface">
            <CalendarToolbar
              visibleDay={visibleDay}
              visiblePeriodStart={visiblePeriodStart}
              headingView={headingView}
              view={view}
              isPhone={isPhone}
              isShowingToday={isShowingToday}
              isHighlightingOverlaps={isHighlightingOverlaps}
              overlapCount={currentWeek.data ? overlapCount : null}
              onViewChange={showView}
              onStep={showAdjacentPeriod}
              onToday={() => showToday()}
              onHighlightOverlapsChange={setIsHighlightingOverlaps}
            />
            <Box borderSide="bottom" border="default">
              {!isPhone && (
                <DayHeaderTrack
                  panelAnchors={panelAnchors}
                  panelRadius={panelRadius}
                  view={view}
                  now={now}
                  trackRef={headerTrackRef}
                />
              )}
              {isPhone && (
                <DayPicker
                  days={getViewDays(visibleWeekStart, 'week')}
                  selectedIndex={getWeekdayIndex(visibleDay)}
                  now={now}
                  onSelect={index => setSelectedDay(addDays(visibleWeekStart, index))}
                />
              )}
            </Box>
          </Box>
        </Box>
        <Box radius="bottom-xl" borderSide="x-bottom" border="default" surface="surface">
          <Box className="py-2 pr-2">
            <HStack
              ref={scrollerRef}
              align="start"
              className="snap-x snap-mandatory scrollbar-none overflow-x-auto overflow-y-hidden overscroll-x-contain [&::-webkit-scrollbar]:hidden"
            >
              {panelAnchors.map((anchor, index) =>
                Math.abs(index - panelRadius) > 1 ? (
                  <Box
                    key={anchor.toISOString()}
                    className="h-0 w-full shrink-0 snap-center snap-always"
                  />
                ) : (
                  <CalendarPanel
                    key={anchor.toISOString()}
                    anchorTime={anchor.getTime()}
                    view={view}
                    entries={getWeekEntries(anchor)}
                    now={now}
                    isCurrent={index === panelRadius}
                    variant={variant}
                    isHighlightingOverlaps={isHighlightingOverlaps}
                  />
                ),
              )}
            </HStack>
          </Box>
          <CalendarLegend isHighlightingOverlaps={isHighlightingOverlaps} />
        </Box>
      </Text>
    </>
  );
}
