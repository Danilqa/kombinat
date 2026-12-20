import { useState } from 'react';
import { Tooltip } from '../tooltip';
import { tv } from '../utils';

export type DayBarTone = 'strong' | 'faint' | 'negative';

type DayBarSize = 'small' | 'medium' | 'large';

export interface DayBarSegment {
  value: number;
  tone: DayBarTone;
}

// A bar's hover area covers half the gap to the next bar, and its tip opens and closes without
// a delay or a fade, so the tip moves from bar to bar as the pointer does.
const dayBarVariants = tv({
  slots: {
    bar: 'relative flex w-full cursor-default flex-col-reverse gap-px rounded-sm before:absolute before:inset-y-0',
    segment: 'w-full rounded-sm',
    tip: 'animate-none data-[state=closed]:animate-none',
  },
  variants: {
    size: {
      small: { bar: 'h-16' },
      medium: { bar: 'h-20' },
      large: { bar: 'h-32' },
    },
    hasCaption: {
      true: { bar: 'before:-inset-x-0.75 sm:before:-inset-x-1' },
      false: { bar: 'before:-inset-x-px' },
    },
    tone: {
      strong: { segment: 'bg-fg' },
      faint: { segment: 'bg-fg-faint' },
      negative: { segment: 'bg-negative' },
    },
  },
});

interface DayBarProps {
  label: string;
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
      <Tooltip.Root
        open={isOpen}
        onOpenChange={setIsOpen}
        delayDuration={0}
        disableHoverableContent
      >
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
            className={dayBarVariants({ size, hasCaption: caption !== null }).bar()}
          >
            {total === 0 ? (
              <div className="h-0.5 w-full rounded-sm bg-line-strong" />
            ) : (
              segments
                .filter(segment => segment.value > 0)
                .map(segment => (
                  <div
                    key={segment.tone}
                    className={dayBarVariants({ tone: segment.tone }).segment()}
                    style={{ height: `max(${(segment.value / maxTotal) * 100}%, 2px)` }}
                  />
                ))
            )}
          </div>
        </Tooltip.Trigger>
        <Tooltip.Content className={dayBarVariants().tip()}>{label}</Tooltip.Content>
      </Tooltip.Root>
      {caption !== null && (
        <span aria-hidden="true" className="text-body-sm text-fg-muted">
          {caption}
        </span>
      )}
    </li>
  );
}
