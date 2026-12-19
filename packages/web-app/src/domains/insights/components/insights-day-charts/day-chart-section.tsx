import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { Card, DayBar, type DayBarSegment, cn, getNextDayBarIndex } from 'design-system';
import { HStack, Box, Text, VStack } from 'design-system/primitives';
import { formatDayMonth, formatWeekday, parseLocalDate } from 'utils/date-time';
import { checkHasDayCaptions } from '../day-captions';

export interface DayChartBar {
  date: string;
  segments: DayBarSegment[];
  summary: string;
}

interface DayChartSectionProps {
  title: string;
  aside: ReactNode;
  bars: DayChartBar[];
}

export function DayChartSection({ title, aside, bars }: DayChartSectionProps) {
  const maxTotal = Math.max(
    ...bars.map(bar => bar.segments.reduce((sum, segment) => sum + segment.value, 0)),
  );
  const hasCaptions = checkHasDayCaptions(bars.length);
  const [first] = bars;
  const [focusedIndex, setFocusedIndex] = useState(bars.length - 1);

  function moveFocus(event: KeyboardEvent<HTMLOListElement>) {
    const next = getNextDayBarIndex(event.key, focusedIndex, bars.length);
    if (next === null) return;
    event.preventDefault();
    setFocusedIndex(next);
    event.currentTarget.querySelectorAll<HTMLElement>('[role=img]')[next]?.focus();
  }

  return (
    <Box as="section">
      <Card.Root padding="inset" className="gap-6">
        <HStack align="baseline" justify="between" gap="4">
          <Text as="h2" variant="title-sm" weight="medium" tone="fg">
            {title}
          </Text>
          {aside}
        </HStack>
        <VStack gap="1.5">
          <HStack
            aria-label={title}
            as="ol"
            className={cn(hasCaptions ? 'gap-1.5 sm:gap-2' : 'gap-0.5')}
            onKeyDown={moveFocus}
          >
            {bars.map((bar, index) => {
              const date = parseLocalDate(bar.date);
              return (
                <DayBar
                  key={bar.date}
                  label={`${formatWeekday(date)} ${formatDayMonth(date)}: ${bar.summary}`}
                  segments={bar.segments}
                  maxTotal={maxTotal}
                  caption={hasCaptions ? formatWeekday(date) : null}
                  size="large"
                  tabIndex={index === focusedIndex ? 0 : -1}
                />
              );
            })}
          </HStack>
          {!hasCaptions && first && (
            <HStack aria-hidden="true" variant="body-sm" tone="muted" justify="between">
              <Text>{formatDayMonth(parseLocalDate(first.date))}</Text>
              <Text>Today</Text>
            </HStack>
          )}
        </VStack>
      </Card.Root>
    </Box>
  );
}
