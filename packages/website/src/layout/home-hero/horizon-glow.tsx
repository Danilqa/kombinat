import { Box } from 'design-system/primitives';

interface HorizonGlowProps {
  width: number;
  top: number;
}

// A warm glow that rises behind the agents and the arc of a horizon over them.
export function HorizonGlow({ width, top }: HorizonGlowProps) {
  return (
    <>
      <Box
        aria-hidden="true"
        className="absolute rounded-full blur-3xl"
        style={{
          left: -width * 0.15,
          width: width * 1.3,
          top: top - 104,
          height: 320,
          background:
            'radial-gradient(50% 50% at 50% 30%, color-mix(in oklab, var(--color-brand-peach) 55%, transparent), color-mix(in oklab, var(--color-brand-pink) 30%, transparent) 45%, color-mix(in oklab, var(--color-brand-violet) 12%, transparent) 70%, transparent 85%)',
          opacity: 0.45,
        }}
      />
      <svg
        aria-hidden="true"
        width={width}
        height={140}
        viewBox={`0 0 ${width} 140`}
        className="absolute left-0 overflow-visible"
        style={{ top: top - 84 }}
      >
        <defs>
          <linearGradient id="horizon-line" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--color-brand-violet)" stopOpacity="0" />
            <stop offset="0.5" stopColor="var(--color-brand-peach)" stopOpacity="0.9" />
            <stop offset="1" stopColor="var(--color-brand-violet)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d={`M0,120 Q${width / 2},-10 ${width},120`}
          stroke="url(#horizon-line)"
          strokeWidth={1}
          fill="none"
        />
      </svg>
    </>
  );
}
