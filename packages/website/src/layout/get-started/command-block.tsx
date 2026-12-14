import { Box, HStack, Text } from 'design-system/primitives';
import { CopyIconButton } from './copy-icon-button';

interface CommandBlockProps {
  title: string;
  code: string;
}

export function CommandBlock({ title, code }: CommandBlockProps) {
  return (
    <Box
      as="figure"
      aria-label={title}
      surface="glass"
      border="default"
      borderSide="all"
      radius="xl"
      className="overflow-hidden"
    >
      <HStack
        align="center"
        justify="between"
        border="faint"
        borderSide="bottom"
        className="py-1 pr-1 pl-4"
      >
        <Text variant="caption" tone="muted" font="mono">
          {title}
        </Text>
        <CopyIconButton text={code} label={`Copy ${title}`} />
      </HStack>
      <Text
        as="pre"
        variant="body-sm"
        tone="prose"
        font="mono"
        className="overflow-x-auto px-4 py-3 whitespace-pre"
      >
        {code}
      </Text>
    </Box>
  );
}
