import { Box, Text, HStack, VStack } from 'design-system/primitives';
import type { BlockedAction } from 'domains/run/types';
import { AllowRule } from './allow-rule';

interface BlockedActionRowProps {
  action: BlockedAction;
}

export function BlockedActionRow({ action }: BlockedActionRowProps) {
  return (
    <VStack as="li" gap="1.5" className="py-2.5 pr-1.5 pl-3 sm:flex-row sm:items-center sm:gap-4">
      <Box className="min-w-0 flex-1">
        <Text as="p" variant="caption" tone="muted">
          {action.tool}
        </Text>
        <Text
          as="p"
          font="mono"
          variant="body-sm"
          tone="fg"
          className="line-clamp-2 break-all"
          title={action.preview}
        >
          {action.preview}
        </Text>
      </Box>
      <HStack
        isWrapping
        align="center"
        gapX="2"
        gapY="1"
        className="min-w-0 sm:max-w-1/2 sm:justify-end"
      >
        {action.rules.map(rule => (
          <AllowRule key={rule} rule={rule} />
        ))}
      </HStack>
    </VStack>
  );
}
