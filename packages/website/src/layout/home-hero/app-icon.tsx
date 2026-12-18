import { BrandMark, cn } from 'design-system';
import { Box } from 'design-system/primitives';
import { HUB_TITLE } from './data';
import { Flash } from './flash';

interface MarkProps {
  size: number;
  className?: string;
}

function Mark({ size, className }: MarkProps) {
  return (
    <Box
      aria-hidden="true"
      className={cn('grid place-items-center text-fg', className)}
      style={{ width: size, height: size }}
    >
      <BrandMark isStill className="size-full" />
    </Box>
  );
}

interface AppIconProps {
  delay: number;
  size: number;
}

const MIRROR_STEEL =
  'linear-gradient(135deg, #f6f9f8 0%, #c3cbc8 10%, #3a413e 20%, #1a1e1c 30%, #b8c1bd 40%, #fbfdfc 45%, #6c7571 52%, #121514 64%, #4d5552 76%, #dfe6e3 86%, #9aa39f 92%, #2a2f2d 100%)';
const FRAME_SHADING =
  'linear-gradient(165deg, rgb(255 255 255 / 0.06), transparent 45%, transparent 60%, rgb(0 0 0 / 0.28))';

export function AppIcon({ delay, size }: AppIconProps) {
  const frame = Math.round(size * 0.055);
  return (
    <Box
      className="relative"
      style={{
        width: size,
        height: size,
        padding: frame,
        borderRadius: '28%',
        backgroundColor: '#5a625f',
        backgroundImage: `${FRAME_SHADING}, ${MIRROR_STEEL}`,
        boxShadow:
          '0 20px 60px -10px color-mix(in oklab, var(--color-brand-violet) 35%, transparent), 0 0 0 1px rgb(0 0 0 / 0.55), inset 0 0 0 1px rgb(255 255 255 / 0.16)',
      }}
    >
      <Box
        className="relative grid size-full place-items-center overflow-hidden bg-raised"
        style={{
          borderRadius: '25%',
          boxShadow: 'inset 3px 4px 4px rgb(0 0 0 / 0.85), 0 0 0 1px rgb(0 0 0 / 0.7)',
        }}
      >
        <Box
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, color-mix(in oklab, var(--color-fg) 10%, transparent), transparent 60%)',
          }}
        />
        <Flash
          delay={delay}
          style={{
            background:
              'radial-gradient(70% 70% at 50% 50%, color-mix(in oklab, var(--color-brand-peach) 40%, transparent), transparent 80%)',
          }}
        />
        <Mark size={Math.round(size * 0.38)} className="relative" />
      </Box>
      <Box className="sr-only">{HUB_TITLE}</Box>
    </Box>
  );
}
