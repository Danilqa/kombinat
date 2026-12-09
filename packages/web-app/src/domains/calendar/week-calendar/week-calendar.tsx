import { useEffect, useEffectEvent, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { match } from 'ts-pattern';
import { Box, Button, ErrorState, HStack, Icon, Text, cn } from 'design-system';
import type { CalendarEntry } from 'domains/calendar/types';
import { countOverlapPairs } from 'domains/calendar/utils';
import { useStoredBoolean } from '@web-app/hooks';
import { useCalendarWeek } from '../queries';
import {
  VIEW_DAYS,
  addDays,
  checkIsSameDay,
  countViewSteps,
  formatViewHeading,
  getDayStart,
  getLengthForMinutes,
  getViewDays,
  getViewStart,
  getWeekStart,
  getWeekdayIndex,
  type CalendarView,
} from './calendar-layout';
import { CalendarLegend } from './calendar-legend';
import { CalendarOptions } from './calendar-options';
import { CalendarPanel } from './calendar-panel';
import { CalendarViewSwitch } from './calendar-view-switch';
import { DayHeader } from './day-header';
import { DayPicker } from './day-picker';
import { useIsPhone } from './use-is-phone';
import { useNow } from './use-now';
import { useSwipePanels, type StepDirection } from './use-swipe-panels';

const NOW_TICK_MS = 60_000;
const HIGHLIGHT_OVERLAPS_KEY = 'kombinat:calendar:highlight-overlaps';
const DAY_VIEW_KEY = 'kombinat:calendar:day-view';
const VIEW_GRID_CLASS_NAMES: Record<CalendarView, string> = {
  week: 'grid-cols-7',
  day: 'grid-cols-1',
};
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
// Room for quick swipes in a row on a phone before the scroller recentres.
const PHONE_PANEL_RADIUS = 3;

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

function checkIsTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName))
  );
}

export function WeekCalendar() {
  const now = useNow(NOW_TICK_MS);
  const isPhone = useIsPhone();
  const [selectedDay, setSelectedDay] = useState(() => getDayStart(new Date()));
  const [isHighlightingOverlaps, setIsHighlightingOverlaps] = useStoredBoolean(
    HIGHLIGHT_OVERLAPS_KEY,
    false,
  );
  const [isDayView, setIsDayView] = useStoredBoolean(DAY_VIEW_KEY, false);
  const view: CalendarView = isPhone || isDayView ? 'day' : 'week';
  const isDetailed = isDayView && !isPhone;
  const headingView: CalendarView = isPhone ? 'week' : view;
  const weekStart = getWeekStart(selectedDay);
  const stepDays = VIEW_DAYS[view];
  const panelRadius = isPhone ? PHONE_PANEL_RADIUS : 1;
  const previousWeek = useCalendarWeek(addDays(weekStart, -7), false);
  const currentWeek = useCalendarWeek(weekStart, true);
  const nextWeek = useCalendarWeek(addDays(weekStart, 7), false);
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

  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || checkIsTypingTarget(event.target)) {
      return;
    }
    // Shortcuts jump at once, so pressing them again and again never waits for a slide.
    match(event.key.toLowerCase())
      .with('j', 'n', () => slide(1, 'instant'))
      .with('k', 'p', () => slide(-1, 'instant'))
      .with('t', () => showToday('instant'))
      .with('d', () => showView('day'))
      .with('w', () => showView('week'))
      .otherwise(() => undefined);
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => handleShortcut(event);
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      {currentWeek.error && <ErrorState message={currentWeek.error.message} />}
      <Text
        as="div"
        tone="fg"
        className={cn(
          '[--hour-height:48px] max-sm:[--hour-height:60px]',
          isDetailed && '[--hour-height:120px]',
        )}
      >
        <Box surface="page" className="sticky top-below-headers z-floating">
          <Box radius="top-xl" borderSide="x-top" border="default" surface="surface">
            <HStack
              borderSide="bottom"
              border="default"
              isWrapping
              align="center"
              justify="between"
              gap="3"
              className="px-4 py-3"
            >
              <Text aria-live="polite" as="h2" variant="title-md" tone="fg" isNumeric>
                <span
                  key={visiblePeriodStart.toISOString()}
                  className="inline-block animate-in duration-md fade-in"
                >
                  {formatViewHeading(visibleDay, headingView)}
                </span>
              </Text>
              <div className="flex items-center gap-1">
                {!isPhone && (
                  <>
                    <CalendarViewSwitch view={view} onViewChange={showView} />
                    <Box
                      aria-hidden="true"
                      as="span"
                      surface="line-strong"
                      className="mx-1 h-4 w-px"
                    />
                  </>
                )}
                <Button
                  variant="tertiary"
                  size="icon-small"
                  aria-label={`Previous ${headingView}`}
                  aria-keyshortcuts="K"
                  onClick={() => showAdjacentPeriod(-1)}
                >
                  <Icon
                    icon={ChevronLeft}
                    className="transition-transform duration-md ease-out-quint group-hover/button:-translate-x-0.5"
                  />
                </Button>
                <Button
                  variant="tertiary"
                  size="nav"
                  isActive={isShowingToday}
                  aria-keyshortcuts="T"
                  onClick={() => showToday()}
                >
                  Today
                </Button>
                <Button
                  variant="tertiary"
                  size="icon-small"
                  aria-label={`Next ${headingView}`}
                  aria-keyshortcuts="J"
                  onClick={() => showAdjacentPeriod(1)}
                >
                  <Icon
                    icon={ChevronRight}
                    className="transition-transform duration-md ease-out-quint group-hover/button:translate-x-0.5"
                  />
                </Button>
                <CalendarOptions
                  isHighlightingOverlaps={isHighlightingOverlaps}
                  overlapCount={currentWeek.data ? overlapCount : null}
                  onHighlightOverlapsChange={setIsHighlightingOverlaps}
                />
              </div>
            </HStack>
            <Box borderSide="bottom" border="default">
              {!isPhone && (
                <div className="flex pr-2">
                  <div className="w-14 shrink-0" />
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div ref={headerTrackRef} className="flex">
                      {panelAnchors.map((anchor, index) => (
                        <div
                          key={anchor.toISOString()}
                          aria-hidden={index !== panelRadius || undefined}
                          className={cn('grid w-full shrink-0', VIEW_GRID_CLASS_NAMES[view])}
                        >
                          {getViewDays(anchor, view).map(day => (
                            <DayHeader
                              key={day.toISOString()}
                              day={day}
                              isToday={checkIsSameDay(day, now)}
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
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
          <div className="py-2 pr-2">
            <HStack borderSide="bottom" border="faint" className="h-[calc(var(--hour-height)*24)]">
              <div className="relative w-12 shrink-0 sm:w-14">
                {HOURS.map(hour => (
                  <Text
                    key={hour}
                    variant="caption"
                    weight="normal"
                    tone="muted"
                    isNumeric
                    className="absolute right-2 -translate-y-1/2"
                    style={{ top: getLengthForMinutes(hour * 60) }}
                  >
                    {formatHour(hour)}
                  </Text>
                ))}
              </div>
              <div
                ref={scrollerRef}
                className="flex min-w-0 flex-1 snap-x snap-mandatory scrollbar-none overflow-x-auto overflow-y-hidden overscroll-x-contain [&::-webkit-scrollbar]:hidden"
              >
                {panelAnchors.map((anchor, index) => (
                  <CalendarPanel
                    key={anchor.toISOString()}
                    days={getViewDays(anchor, view)}
                    entries={getWeekEntries(anchor)}
                    now={now}
                    isCurrent={index === panelRadius}
                    isDetailed={isDetailed}
                    isHighlightingOverlaps={isHighlightingOverlaps}
                  />
                ))}
              </div>
            </HStack>
          </div>
          <CalendarLegend isHighlightingOverlaps={isHighlightingOverlaps} />
        </Box>
      </Text>
    </>
  );
}
