import { cn } from 'design-system';

interface LegendItemProps {
  label: string;
  className: string;
}

function LegendItem({ label, className }: LegendItemProps) {
  return (
    <span className="flex items-center gap-1.5">
      <span aria-hidden="true" className={cn('h-1.5 w-3 rounded-full', className)} />
      {label}
    </span>
  );
}

interface ForecastBarProps {
  usedRatio: number;
  plannedRatio: number;
}

// The bar stretches past the limit when the forecast does, so the mark at 100% stays in view.
export function ForecastBar({ usedRatio, plannedRatio }: ForecastBarProps) {
  const used = Math.min(usedRatio, 1);
  const total = usedRatio + plannedRatio;
  const scale = Math.max(1, total);
  const plannedInLimit = Math.max(0, Math.min(total, 1) - used);
  const overLimit = Math.max(0, total - Math.max(1, used));
  const toWidth = (ratio: number) => `${(ratio / scale) * 100}%`;
  return (
    <div className="space-y-2">
      <div aria-hidden="true" className="relative">
        <div className="flex h-1.5 overflow-hidden rounded-full bg-overlay">
          <span className="bg-fg" style={{ width: toWidth(used) }} />
          <span className="bg-fg-muted" style={{ width: toWidth(plannedInLimit) }} />
          <span className="bg-negative" style={{ width: toWidth(overLimit) }} />
        </div>
        {total > 1 && (
          <span
            className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-fg"
            style={{ left: toWidth(1) }}
          />
        )}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-fg-muted">
        <LegendItem label="Used" className="bg-fg" />
        <LegendItem label="Planned runs" className="bg-fg-muted" />
        {overLimit > 0 && <LegendItem label="Over the limit" className="bg-negative" />}
      </div>
    </div>
  );
}
