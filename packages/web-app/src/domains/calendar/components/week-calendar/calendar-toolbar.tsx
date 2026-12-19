import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Icon } from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import { formatViewHeading, type CalendarView } from './calendar-layout';
import { CalendarOptions } from './calendar-options';
import { CalendarViewSwitch } from './calendar-view-switch';
import type { StepDirection } from './use-swipe-panels';

interface CalendarToolbarProps {
  visibleDay: Date;
  visiblePeriodStart: Date;
  headingView: CalendarView;
  view: CalendarView;
  isPhone: boolean;
  isShowingToday: boolean;
  isHighlightingOverlaps: boolean;
  overlapCount: number | null;
  onViewChange: (view: CalendarView) => void;
  onStep: (direction: StepDirection) => void;
  onToday: () => void;
  onHighlightOverlapsChange: (isHighlighting: boolean) => void;
}

export function CalendarToolbar({
  visibleDay,
  visiblePeriodStart,
  headingView,
  view,
  isPhone,
  isShowingToday,
  isHighlightingOverlaps,
  overlapCount,
  onViewChange,
  onStep,
  onToday,
  onHighlightOverlapsChange,
}: CalendarToolbarProps) {
  return (
    <HStack
      borderSide="bottom"
      border="default"
      isWrapping
      align="center"
      justify="between"
      gap="3"
      className="px-4 py-3 sm:px-6"
    >
      <Text aria-live="polite" as="h2" variant="title-md" tone="fg" isNumeric>
        <Text
          key={visiblePeriodStart.toISOString()}
          className="inline-block animate-in duration-md fade-in"
        >
          {formatViewHeading(visibleDay, headingView)}
        </Text>
      </Text>
      <HStack align="center" gap="1">
        {!isPhone && (
          <>
            <CalendarViewSwitch view={view} onViewChange={onViewChange} />
            <Box aria-hidden="true" as="span" surface="line-strong" className="mx-1 h-4 w-px" />
          </>
        )}
        <Button
          variant="tertiary"
          size="icon-small"
          aria-label={`Previous ${headingView}`}
          aria-keyshortcuts="K"
          onClick={() => onStep(-1)}
        >
          <Icon size="sm" icon={ChevronLeft} nudge="left" />
        </Button>
        <Button
          variant="tertiary"
          size="nav"
          isActive={isShowingToday}
          aria-keyshortcuts="T"
          onClick={() => onToday()}
        >
          Today
        </Button>
        <Button
          variant="tertiary"
          size="icon-small"
          aria-label={`Next ${headingView}`}
          aria-keyshortcuts="J"
          onClick={() => onStep(1)}
        >
          <Icon size="sm" icon={ChevronRight} nudge="right" />
        </Button>
        <CalendarOptions
          isHighlightingOverlaps={isHighlightingOverlaps}
          overlapCount={overlapCount}
          onHighlightOverlapsChange={onHighlightOverlapsChange}
        />
      </HStack>
    </HStack>
  );
}
