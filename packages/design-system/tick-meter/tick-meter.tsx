import { HStack, Box } from '../primitives';
import { cn } from '../utils';

interface TickMeterProps {
  value: number;
  ticks?: number;
  className?: string;
}

function getTickSurface(index: number, filled: number) {
  if (index === filled - 1) return 'fg';
  return index < filled ? 'fg-muted' : 'line-strong';
}

export function TickMeter({ value, ticks = 40, className }: TickMeterProps) {
  const filled = value <= 0 ? 0 : Math.max(1, Math.round(Math.min(value, 1) * ticks));
  return (
    <HStack aria-hidden="true" justify="between" className={cn('h-3 w-full', className)}>
      {Array.from({ length: ticks }, (_, index) => (
        <Box
          key={index}
          as="span"
          radius="full"
          surface={getTickSurface(index, filled)}
          className="h-full w-0.5"
        />
      ))}
    </HStack>
  );
}
