import { useId, useRef, useState } from 'react';
import type { FocusEvent } from 'react';
import { Button, Markdown, cn } from 'design-system';
import { Box, Text } from 'design-system/primitives';
import { useHasOverflow } from './use-has-overflow';

interface FoldedMarkdownProps {
  source: string;
}

function FoldedMarkdown({ source }: FoldedMarkdownProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const hasOverflow = useHasOverflow(ref);

  function expandOnHiddenFocus(event: FocusEvent<HTMLDivElement>) {
    const box = event.currentTarget;
    const isHidden =
      box.scrollTop > 0 ||
      event.target.getBoundingClientRect().bottom > box.getBoundingClientRect().bottom;
    if (isExpanded || !isHidden) return;
    box.scrollTop = 0;
    setIsExpanded(true);
  }

  return (
    <Box>
      <Box
        id={id}
        ref={ref}
        onFocus={expandOnHiddenFocus}
        className={cn(!isExpanded && 'line-clamp-10')}
      >
        <Markdown source={source} minHeadingLevel={3} size="small" />
      </Box>
      {(hasOverflow || isExpanded) && (
        <Button
          variant="tertiary"
          size="small"
          aria-expanded={isExpanded}
          aria-controls={id}
          className="mt-1 -ml-3"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? 'Show less' : 'Show all'}
        </Button>
      )}
    </Box>
  );
}

interface ApprovalResultProps {
  result: string | null;
}

export function ApprovalResult({ result }: ApprovalResultProps) {
  if (result === null) {
    return (
      <Text as="p" variant="body-sm" tone="muted">
        This run left no result
      </Text>
    );
  }
  return <FoldedMarkdown source={result} />;
}
