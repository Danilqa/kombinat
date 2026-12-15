import { Check, Copy } from 'lucide-react';
import { isMatching } from 'ts-pattern';
import { Button, useCopyToClipboard, Icon } from 'design-system';
import { Box, HStack } from 'design-system/primitives';

interface AllowRuleProps {
  rule: string;
}

export function AllowRule({ rule }: AllowRuleProps) {
  const { state, copy } = useCopyToClipboard();
  const isCopied = isMatching('copied', state);
  return (
    <HStack as="span" align="center" gap="0.5" className="max-w-full min-w-0">
      <Box
        as="code"
        radius="md"
        surface="warning-soft"
        font="mono"
        variant="caption"
        tone="warning"
        className="min-w-0 px-1.5 py-0.5 break-all"
      >
        {rule}
      </Box>
      <Button
        variant="tertiary"
        size="icon-small"
        phoneSize="large"
        className="shrink-0"
        aria-label={isCopied ? 'Copied' : `Copy the rule ${rule}`}
        title="Copy rule"
        onClick={() => copy(rule)}
      >
        {isCopied ? <Icon icon={Check} size="sm" /> : <Icon icon={Copy} size="sm" />}
      </Button>
    </HStack>
  );
}
