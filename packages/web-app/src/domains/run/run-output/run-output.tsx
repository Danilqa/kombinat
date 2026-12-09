import { CodeBlock, Markdown, Separator, Text } from 'design-system';
import type { RunRecord } from 'domains/run/types';

interface RunOutputProps {
  run: RunRecord;
}

export function RunOutput({ run }: RunOutputProps) {
  return (
    <div className="space-y-4 p-4">
      {run.error && (
        <div>
          <Text as="div" variant="eyebrow" className="mb-2">
            Error
          </Text>
          <CodeBlock label="Run error" tone="negative" className="max-h-80">
            {run.error}
          </CodeBlock>
        </div>
      )}
      {run.error && run.resultText && <Separator />}
      {run.resultText && (
        <div>
          <Text as="div" variant="eyebrow" className="mb-2">
            Result
          </Text>
          <Markdown source={run.resultText} minHeadingLevel={2} />
        </div>
      )}
    </div>
  );
}
