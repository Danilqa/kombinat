import type { ReactNode } from 'react';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import { Flash } from './flash';

interface ChipProps {
  icon: ReactNode;
  label: string;
  delay: number;
  isIconOnly?: boolean;
}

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
