import type { ReactNode } from 'react';
import { Box, Text } from 'design-system/primitives';

interface CodePanelProps {
  title: string;
  children: ReactNode;
}

export function CodePanel({ title, children }: CodePanelProps) {
  return (
    <Box
      as="figure"
      className="overflow-hidden rounded-xl border border-line bg-glass backdrop-blur-sm"
    >
      <Text
        as="figcaption"
        className="border-b border-line-faint px-4 py-2 font-mono text-caption text-fg-muted"
      >
        {title}
      </Text>
      <Text as="pre" className="overflow-x-auto px-4 py-3 font-mono text-body-sm text-fg-prose">
        {children}
      </Text>
    </Box>
  );
}
