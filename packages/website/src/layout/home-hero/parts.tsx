import type { ReactNode } from 'react';
import { BrandMark, cn } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import { HUB_TITLE } from './data';
import { Flash } from './stage';

interface MarkProps {
  size: number;
  className?: string;
}

// The brand mark at any size, still: it fills its box.
function Mark({ size, className }: MarkProps) {
  return (
    <Box
      aria-hidden="true"
      className={cn('grid place-items-center text-fg [&_svg]:size-full', className)}
      style={{ width: size, height: size }}
    >
      <BrandMark isStill />
    </Box>
  );
}

interface AppIconProps {
  delay: number;
  size: number;
}

// The mirror-polished steel of the frame, as a studio reflection across it from corner to corner.
const MIRROR_STEEL =
  'linear-gradient(135deg, #f6f9f8 0%, #c3cbc8 10%, #3a413e 20%, #1a1e1c 30%, #b8c1bd 40%, #fbfdfc 45%, #6c7571 52%, #121514 64%, #4d5552 76%, #dfe6e3 86%, #9aa39f 92%, #2a2f2d 100%)';
// The frame is lighter at the top and darker underneath, as if lit from above.
const FRAME_SHADING =
  'linear-gradient(165deg, rgb(255 255 255 / 0.06), transparent 45%, transparent 60%, rgb(0 0 0 / 0.28))';

// The squircle of an app icon in a polished steel frame, lit from above, with the mark in the middle.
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

interface ChipProps {
  icon: ReactNode;
  label: string;
  delay: number;
  isIconOnly?: boolean;
}

// A pill of glass with an icon and a name, or a round one with the name below it.
export function Chip({ icon, label, delay, isIconOnly = false }: ChipProps) {
  if (isIconOnly) {
    return (
      <VStack align="center" gap="1.5">
        <Box className="relative grid size-10 place-items-center overflow-hidden rounded-full border border-line-strong bg-glass backdrop-blur-md">
          <Flash delay={delay} className="rounded-full bg-hover" />
          {icon}
        </Box>
        <Text variant="caption" tone="secondary" className="whitespace-nowrap">
          {label}
        </Text>
      </VStack>
    );
  }
  return (
    <HStack
      align="center"
      gap="2"
      className="relative h-9 overflow-hidden rounded-full border border-line-strong bg-glass px-3.5 whitespace-nowrap backdrop-blur-md"
    >
      <Flash delay={delay} className="rounded-full bg-hover" />
      {icon}
      <Text variant="body" tone="fg" className="relative">
        {label}
      </Text>
    </HStack>
  );
}
