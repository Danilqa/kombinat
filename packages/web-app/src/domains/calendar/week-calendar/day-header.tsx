import { match } from 'ts-pattern';
import type { BoxVariantProps } from 'design-system/primitives';
import { HStack, Text, VStack } from 'design-system/primitives';
import { formatWeekday } from 'utils/date-time';
import { checkIsWeekend } from './calendar-layout';

type DayTone = 'today' | 'weekday' | 'weekend';

interface DayLook extends Pick<BoxVariantProps, 'surface' | 'tone'> {}

const dayHeaderLooks: Record<DayTone, DayLook> = {
  today: { tone: 'fg' },
  weekday: { tone: 'muted' },
  weekend: { tone: 'muted' },
};

const dayNumberLooks: Record<DayTone, DayLook> = {
  today: { surface: 'fg', tone: 'page' },
  weekday: { tone: 'fg' },
  weekend: { tone: 'muted' },
};

function getDayTone(day: Date, isToday: boolean): DayTone {
  return match({ isToday, isWeekend: checkIsWeekend(day) })
    .with({ isToday: true }, () => 'today' as const)
    .with({ isWeekend: true }, () => 'weekend' as const)
    .otherwise(() => 'weekday' as const);
}

interface DayHeaderProps {
  day: Date;
  isToday: boolean;
}

export function DayHeader({ day, isToday }: DayHeaderProps) {
  const tone = getDayTone(day, isToday);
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
