import { CodeBlock, Markdown, Separator } from 'design-system';
import { Text, Box } from 'design-system/primitives';
import type { RunRecord } from 'domains/run/types';

interface RunOutputProps {
  run: RunRecord;
}

export function RunOutput({ run }: RunOutputProps) {
  return (
    <Box className="space-y-4 p-4">
      {run.error && (
        <Box>
          <Text as="div" variant="eyebrow" className="mb-2">
            Error
          </Text>
          <CodeBlock label="Run error" tone="negative" className="max-h-80">
            {run.error}
          </CodeBlock>
        </Box>
      )}
      {run.error && run.resultText && <Separator />}
      {run.resultText && (
        <Box>
          <Text as="div" variant="eyebrow" className="mb-2">
            Result
          </Text>
          <Markdown source={run.resultText} minHeadingLevel={2} />
        </Box>
      )}
    </Box>
  );
}
