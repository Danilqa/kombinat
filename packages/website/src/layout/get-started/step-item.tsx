import type { ReactNode } from 'react';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import type { Step } from './setup-ways';

interface StepNumberProps {
  children: ReactNode;
}

function StepNumber({ children }: StepNumberProps) {
  return (
    <Box
      surface="page"
      border="strong"
      borderSide="all"
      radius="full"
      variant="caption"
      tone="muted"
      font="mono"
      className="relative grid size-7 shrink-0 place-items-center"
    >
      {children}
    </Box>
  );
}

interface StepItemProps {
  step: Step;
  number: number;
  isLast: boolean;
}

export function StepItem({ step, number, isLast }: StepItemProps) {
  return (
    <HStack as="li" align="start" gap="4" className="relative pb-8 last:pb-0">
      {!isLast && (
        <Box aria-hidden="true" surface="line" className="absolute top-9 bottom-1 left-3.5 w-px" />
      )}
      <StepNumber>{number}</StepNumber>
      <VStack align="start" gap="3" className="min-w-0 flex-1 pt-0.5">
        <VStack gap="1">
          <Text variant="body" tone="fg" weight="medium">
            {step.title}
          </Text>
          <Text as="p" variant="body-sm" tone="secondary" className="max-w-xl">
            {step.text}
          </Text>
        </VStack>
        {step.detail && <Box className="w-full">{step.detail}</Box>}
      </VStack>
    </HStack>
  );
}
