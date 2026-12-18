import { cn } from '../utils';

const VIEW_BOX = '0 0 64 64';
const SMOKE_PATH = 'M46.4 23.21A9 9 0 0 1 46.4 10.48L52.88 4L55.71 6.83A5 5 0 0 1 55.71 13.9Z';
// A puff is an svg of its own: a transform inside an svg is drawn on the main thread every frame.
const SMOKE_CLASS_NAME =
  'absolute inset-0 size-full origin-[73.4375%_35.9375%] motion-safe:animate-smoke-drift';

interface BrandMarkProps {
  isStill?: boolean;
  className?: string;
}

interface SmokeProps {
  className?: string;
}

function Smoke({ className }: SmokeProps) {
  return (
    <svg viewBox={VIEW_BOX} focusable="false" className={className}>
      <path d={SMOKE_PATH} />
    </svg>
  );
}

export function BrandMark({ isStill = false, className }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn('relative block size-4.5 shrink-0 fill-current', className)}
    >
      <svg viewBox={VIEW_BOX} focusable="false" className="size-full overflow-visible">
        <path d="M15.82 60H6.82A24 24 0 0 1 13.85 43.03L21.38 35.5V46.57A4 4 0 0 1 20.21 49.4A15 15 0 0 0 15.82 60Z" />
        <path d="M28.82 60H19.82A11 11 0 0 1 23.04 52.22L39.77 35.5V46.57A4 4 0 0 1 38.6 49.4L29.41 58.59A2 2 0 0 0 28.82 60Z" />
        <path d="M52.77 60H43.77V35.23A9 9 0 0 1 46.4 28.86L52.77 22.5Z" />
        {isStill && <path d={SMOKE_PATH} />}
      </svg>
      {!isStill && (
        <>
          <Smoke className={SMOKE_CLASS_NAME} />
          <Smoke className={cn(SMOKE_CLASS_NAME, '[animation-delay:-1.8s]')} />
        </>
      )}
    </span>
  );
}
