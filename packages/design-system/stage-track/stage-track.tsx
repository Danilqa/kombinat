import { tv } from '../utils';

export type StageTrackTone = 'positive' | 'warning' | 'info' | 'ghost';

type StagePosition = 'skipped' | 'passed' | 'current' | 'ahead';

const stageTrackVariants = tv({
  slots: {
    track: 'inline-flex shrink-0 items-center',
    line: 'h-px w-1.5 forced-colors:bg-[CanvasText]',
    node: 'box-border shrink-0 rounded-full forced-colors:border-[CanvasText]',
  },
  variants: {
    position: {
      skipped: { line: 'bg-line', node: 'size-1 bg-line-strong' },
      passed: { node: 'size-1.5' },
      current: { node: 'size-3 border-2' },
      ahead: { line: 'bg-line-strong', node: 'size-1.5 border border-line-strong' },
    },
    tone: {
      positive: {},
      warning: {},
      info: {},
      ghost: {},
    },
  },
  compoundVariants: [
    { position: ['passed', 'current'], tone: 'ghost', class: { line: 'bg-fg-muted' } },
    {
      position: ['passed', 'current'],
      tone: ['positive', 'warning', 'info'],
      class: { line: 'bg-positive' },
    },
    { position: 'passed', tone: 'ghost', class: { node: 'bg-fg-muted' } },
    { position: 'passed', tone: ['positive', 'warning', 'info'], class: { node: 'bg-positive' } },
    { position: 'current', tone: 'positive', class: { node: 'border-positive' } },
    { position: 'current', tone: 'warning', class: { node: 'border-warning' } },
    { position: 'current', tone: 'info', class: { node: 'border-info' } },
    { position: 'current', tone: 'ghost', class: { node: 'border-fg-muted' } },
  ],
});

function getStagePosition(index: number, start: number, current: number): StagePosition {
  if (index < start) return 'skipped';
  if (index < current) return 'passed';
  return index === current ? 'current' : 'ahead';
}

interface StageTrackProps {
  label: string;
  stages: number;
  current: number;
  start?: number;
  tone: StageTrackTone;
  className?: string;
}

interface StageProps {
  position: StagePosition;
  tone: StageTrackTone;
  hasLine: boolean;
}

function Stage({ position, tone, hasLine }: StageProps) {
  const { line, node } = stageTrackVariants({ position, tone });
  return (
    <>
      {hasLine && <span className={line()} />}
      <span className={node()} />
    </>
  );
}

export function StageTrack({
  label,
  stages,
  current,
  start = 0,
  tone,
  className,
}: StageTrackProps) {
  return (
    <span role="img" aria-label={label} className={stageTrackVariants().track({ className })}>
      {Array.from({ length: stages }, (_, index) => (
        <Stage
          key={index}
          position={getStagePosition(index, start, current)}
          tone={tone}
          hasLine={index > 0}
        />
      ))}
    </span>
  );
}
