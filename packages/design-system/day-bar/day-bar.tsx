import { useState } from 'react';
import { Tooltip } from '../tooltip';
import { cn } from '../utils';

export type DayBarTone = 'strong' | 'faint' | 'negative';

type DayBarSize = 'small' | 'medium' | 'large';

export interface DayBarSegment {
  value: number;
  tone: DayBarTone;
}

const toneClassNames: Record<DayBarTone, string> = {
  strong: 'bg-fg',
  faint: 'bg-fg-faint',
  negative: 'bg-negative',
};

const sizeClassNames: Record<DayBarSize, string> = {
  small: 'h-16',
  medium: 'h-20',
  large: 'h-32',
};

interface DayBarProps {
  label: string;
  // Bottom first.
  segments: DayBarSegment[];
  maxTotal: number;
  caption: string | null;
  size?: DayBarSize;
  tabIndex?: number;
}

export function DayBar({
  label,
  segments,
  maxTotal,
  caption,
  size = 'small',
  tabIndex = 0,
}: DayBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  return (
    <li className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
      <Tooltip.Root open={isOpen} onOpenChange={setIsOpen}>
        {/* Radix closes a tooltip on click and ignores taps. Here a click or tap opens it. */}
        <Tooltip.Trigger
          asChild
          onClick={event => {
            event.preventDefault();
            setIsOpen(true);
          }}
        >
          <div
            role="img"
            aria-label={label}
            tabIndex={tabIndex}
            className={cn(
              'flex w-full cursor-default flex-col-reverse gap-px rounded-sm',
              sizeClassNames[size],
            )}
          >
            {total === 0 ? (
              <div className="h-0.5 w-full rounded-sm bg-line-strong" />
            ) : (
              segments
                .filter(segment => segment.value > 0)
                .map(segment => (
                  <div
                    key={segment.tone}
                    className={cn('w-full rounded-sm', toneClassNames[segment.tone])}
                    style={{ height: `max(${(segment.value / maxTotal) * 100}%, 2px)` }}
                  />
                ))
            )}
          </div>
        </Tooltip.Trigger>
        <Tooltip.Content>{label}</Tooltip.Content>
      </Tooltip.Root>
      {caption !== null && (
        <span aria-hidden="true" className="text-body-sm text-fg-muted">
          {caption}
        </span>
      )}
    </li>
  );
}
