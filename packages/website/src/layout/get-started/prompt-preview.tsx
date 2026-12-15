import { CodeBlock } from 'design-system';
import { INSTALL_PROMPT } from './install-prompt';

export function PromptPreview() {
  return (
    <CodeBlock label="Prompt for your agent" className="max-h-44">
      {INSTALL_PROMPT}
    </CodeBlock>
  );
}
