import { CodeBlock } from 'design-system';
import { HStack, Text } from 'design-system/primitives';
import type { HookItem } from 'domains/transcript/types';
import { getHookLabel } from 'domains/transcript/utils';

interface HookRowProps {
  item: HookItem;
}

export function HookRow({ item }: HookRowProps) {
  return (
    <Text as="div" variant="body-sm" tone="muted" className="space-y-2">
      <HStack isWrapping align="baseline" gapX="3" gapY="1">
        <Text variant="body" weight="medium" tone="fg">
          {getHookLabel(item.phase)}
        </Text>
        <Text font="mono" className="min-w-0 wrap-anywhere">
          {item.command}
        </Text>
        <Text font="mono" isNumeric tone={item.exitCode !== 0 ? 'negative' : undefined}>
          exit {item.exitCode ?? '?'}
        </Text>
      </HStack>
      {item.output && (
        <CodeBlock label="Hook output" className="max-h-60">
          {item.output}
        </CodeBlock>
      )}
    </Text>
  );
}
