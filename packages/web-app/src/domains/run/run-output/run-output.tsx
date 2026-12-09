import { CodeBlock, Markdown, Separator } from 'design-system';
import type { RunRecord } from 'domains/run/types';

interface RunOutputProps {
  run: RunRecord;
}

export function RunOutput({ run }: RunOutputProps) {
  return (
    <div className="space-y-4 p-4">
      {run.error && (
        <div>
          <div className="mb-2 eyebrow">Error</div>
          <CodeBlock
            label="Run error"
            className="max-h-80 border-transparent bg-negative-soft text-negative"
          >
            {run.error}
          </CodeBlock>
        </div>
      )}
      {run.error && run.resultText && <Separator />}
      {run.resultText && (
        <div>
          <div className="mb-2 eyebrow">Result</div>
          <Markdown source={run.resultText} minHeadingLevel={2} />
        </div>
      )}
    </div>
  );
}
