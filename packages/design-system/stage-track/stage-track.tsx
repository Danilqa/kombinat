import { tv } from '../utils';

export type StageTrackTone = 'faint' | 'strong' | 'positive' | 'warning' | 'info' | 'ghost';

const stageTrackVariants = tv({
  slots: {
    track: 'inline-flex shrink-0 items-center gap-0.5',
    segment: 'h-1 w-3 rounded-full forced-colors:bg-[CanvasText]',
  },
  variants: {
    tone: {
      faint: { segment: 'bg-line' },
      strong: { segment: 'bg-line-strong' },
      positive: { segment: 'bg-positive' },
      warning: { segment: 'bg-warning' },
      info: { segment: 'bg-info' },
      ghost: { segment: 'bg-fg-muted' },
    },
  },
});

interface StageTrackProps {
  label: string;
  segments: StageTrackTone[];
  className?: string;
}

export function StageTrack({ label, segments, className }: StageTrackProps) {
  return (
    <span role="img" aria-label={label} className={stageTrackVariants().track({ className })}>
      {segments.map((tone, index) => (
        <span key={index} className={stageTrackVariants({ tone }).segment()} />
      ))}
    </span>
  );
}
