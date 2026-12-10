import { ChevronRight, CircleAlert, Loader } from 'lucide-react';
import { CodeBlock, Collapsible, Icon } from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import type { ToolItem } from 'domains/transcript/types';
import {
  countToolSearchMatches,
  formatToolInput,
  getToolResultText,
} from 'domains/transcript/utils';

interface ToolRowProps {
  item: ToolItem;
  isPending: boolean;
  search: string;
}

export function ToolRow({ item, isPending, search }: ToolRowProps) {
  const hasError = item.result?.isError === true;
  const searchMatchCount = countToolSearchMatches(item, search);
  return (
    <Collapsible.Root>
      <Collapsible.Trigger asChild>
        <HStack
          type="button"
          as="button"
          radius="sm"
          font="mono"
          variant="body-sm"
          tone="muted"
          align="center"
          gap="2"
          className="group min-h-7 w-full text-left"
        >
          <Icon
            icon={ChevronRight}
            size="sm"
            tone="faint"
            hoverTone="muted"
            openTone="muted"
            className="shrink-0 transition-[rotate,color] duration-md ease-out-quint group-data-[state=open]:rotate-90"
          />
          <Text
            weight="medium"
            tone="secondary"
            groupHoverTone="fg"
            className="min-w-0 wrap-anywhere transition-colors"
          >
            {item.name}
          </Text>
          {/* Search skips this cut-off line and finds its text in the input, which it opens. */}
          <Text
            data-search-skip
            groupHoverTone="secondary"
            className="min-w-0 flex-1 truncate transition-colors"
          >
            {item.preview}
          </Text>
          {hasError && (
            <>
              <Icon icon={CircleAlert} size="sm" tone="negative" className="shrink-0" />
              <Text className="sr-only">Failed</Text>
            </>
          )}
          {isPending && !item.result && (
            <>
              <Icon icon={Loader} size="sm" spin="regular" tone="muted" className="shrink-0" />
              <Text className="sr-only">In progress</Text>
            </>
          )}
        </HStack>
      </Collapsible.Trigger>
      {/* Search counts the matches of a closed tool call from here and opens it to show one. */}
      <Collapsible.Content data-search-matches={searchMatchCount}>
        <Box className="pt-1 pb-3">
          <Box borderSide="left" border="strong" className="ml-1.75 space-y-3 pl-4">
            <Box>
              <Text data-search-skip as="div" variant="eyebrow" className="mb-1.5">
                Input
              </Text>
              <CodeBlock label="Tool input" className="max-h-80">
                {formatToolInput(item)}
              </CodeBlock>
            </Box>
            <Box>
              <Text data-search-skip as="div" variant="eyebrow" className="mb-1.5">
                {hasError ? 'Error' : 'Result'}
              </Text>
              <CodeBlock
                label={hasError ? 'Tool error' : 'Tool result'}
                tone={hasError ? 'negative' : 'default'}
                className="max-h-96"
              >
                {getToolResultText(item)}
              </CodeBlock>
            </Box>
          </Box>
        </Box>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}
