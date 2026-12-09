import { useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { Card, DayBar, cn, getNextDayBarIndex } from 'design-system';
import type { RoutineName } from 'domains/routine/ids';
import { formatMetric, getMetricLabel } from 'domains/run/utils';
import { getRoutinePath } from '@web-app/paths';

export interface MetricBar {
  key: string;
  label: string;
  value: number;
  caption: string | null;
  isHighlighted: boolean;
}

interface MetricCardProps {
  name: string;
  routine: RoutineName | null;
  value: number;
  note: string;
  bars: MetricBar[];
}

export function MetricCard({ name, routine, value, note, bars }: MetricCardProps) {
  const label = getMetricLabel(name);
  const maxTotal = Math.max(...bars.map(bar => bar.value));
  const hasCaptions = bars.some(bar => bar.caption !== null);
  const [focusedIndex, setFocusedIndex] = useState(bars.length - 1);

  function moveFocus(event: KeyboardEvent<HTMLOListElement>) {
    const next = getNextDayBarIndex(event.key, focusedIndex, bars.length);
    if (next === null) return;
    event.preventDefault();
    setFocusedIndex(next);
    event.currentTarget.querySelectorAll<HTMLElement>('[role=img]')[next]?.focus();
  }

  return (
    <Card.Root className="gap-4 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-body font-medium text-fg" title={name}>
            {label}
          </h3>
          {routine !== null && (
            <Link
              to={getRoutinePath(routine)}
              className="block truncate text-body-sm text-fg-muted underline-offset-4 hover:underline"
            >
              {routine}
            </Link>
          )}
        </div>
        <div className="shrink-0 text-right">
          <div className="text-title-sm font-medium text-fg tabular-nums">
            {formatMetric(value)}
          </div>
          <div className="text-body-sm text-fg-muted">{note}</div>
        </div>
      </div>
      <ol
        aria-label={label}
        className={cn('flex', hasCaptions ? 'gap-1.5 sm:gap-2' : 'gap-0.5')}
        onKeyDown={moveFocus}
      >
        {bars.map((bar, index) => (
          <DayBar
            key={bar.key}
            label={bar.label}
            segments={[
              { value: bar.value, className: bar.isHighlighted ? 'bg-fg' : 'bg-fg-faint' },
            ]}
            maxTotal={maxTotal}
            caption={bar.caption}
            className="h-20"
            tabIndex={index === focusedIndex ? 0 : -1}
          />
        ))}
      </ol>
    </Card.Root>
  );
}
