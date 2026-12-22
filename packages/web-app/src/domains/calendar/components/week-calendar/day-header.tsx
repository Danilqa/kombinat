import type { BoxVariantProps } from 'design-system/primitives';
import { HStack, Text, VStack } from 'design-system/primitives';
import { formatWeekday } from 'utils/date-time';

type DayTone = 'today' | 'weekday';

interface DayLook extends Pick<BoxVariantProps, 'surface' | 'tone'> {}

const dayHeaderLooks: Record<DayTone, DayLook> = {
  today: { tone: 'fg' },
  weekday: { tone: 'muted' },
};

const dayNumberLooks: Record<DayTone, DayLook> = {
  today: { surface: 'fg', tone: 'page' },
  weekday: { tone: 'fg' },
};

interface DayHeaderProps {
  day: Date;
  isToday: boolean;
}

export function DayHeader({ day, isToday }: DayHeaderProps) {
  const tone: DayTone = isToday ? 'today' : 'weekday';
  return (
    <VStack as="span" align="center" gap="1" className="py-2.5">
      <Text variant="caption" tone={dayHeaderLooks[tone].tone}>
        {formatWeekday(day)}
      </Text>
      <HStack
        as="span"
        radius="full"
        variant="title-sm"
        isNumeric
        align="center"
        justify="center"
        {...dayNumberLooks[tone]}
        className="size-7"
      >
        {day.getDate()}
      </HStack>
    </VStack>
  );
}
