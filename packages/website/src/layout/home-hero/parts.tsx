import type { ReactNode } from 'react';
import { BrandMark, cn } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import { HUB_TITLE } from './data';
import { Flash } from './stage';

interface MarkProps {
  size: number;
  className?: string;
}

// The brand mark at any size: it fills its box.
function Mark({ size, className }: MarkProps) {
  return (
    <Box
      aria-hidden="true"
      className={cn('grid place-items-center text-fg [&_svg]:size-full', className)}
      style={{ width: size, height: size }}
    >
      <BrandMark />
    </Box>
  );
}

interface AppIconProps {
  delay: number;
  size: number;
}

// The squircle of an app icon, lit from above, with the mark in the middle.
export function AppIcon({ delay, size }: AppIconProps) {
  return (
    <Box
      className="relative grid place-items-center overflow-hidden border border-line-strong bg-raised"
      style={{
        width: size,
        height: size,
        borderRadius: '28%',
        boxShadow:
          '0 20px 60px -10px color-mix(in oklab, var(--color-brand-violet) 35%, transparent), inset 0 1px 0 color-mix(in oklab, var(--color-fg) 18%, transparent)',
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
      <Mark size={Math.round(size * 0.42)} className="relative" />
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
