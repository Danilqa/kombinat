import { RotateCcw } from 'lucide-react';
import { match } from 'ts-pattern';
import { Button, Icon } from 'design-system';
import { HStack, Text } from 'design-system/primitives';
import type { RoutineTemplate } from 'domains/template/types';

interface PromptFooterProps {
  template: RoutineTemplate;
  prompt: string;
  isPromptBlank: boolean;
  isSubmitted: boolean;
  onReset: () => void;
}

export function PromptFooter({
  template,
  prompt,
  isPromptBlank,
  isSubmitted,
  onReset,
}: PromptFooterProps) {
  const isPromptChanged = prompt !== template.prompt;
  const promptHint = match(template.agent)
    .with('command', () => 'The command gets this text as its input')
    .with('claude', 'codex', () => 'Change it to fit your project')
    .exhaustive();
  return (
    <HStack as="span" align="center" gap="2" className="min-h-7 min-w-0">
      {isSubmitted && isPromptBlank ? (
        <Text tone="negative">Enter a prompt for the agent</Text>
      ) : (
        <Text className="min-w-0 truncate">
          {isPromptChanged ? 'Changed from the template' : promptHint}
        </Text>
      )}
      {isPromptChanged && (
        <Button type="button" variant="tertiary" size="small" onClick={onReset}>
          <Icon icon={RotateCcw} size="sm" />
          Reset
        </Button>
      )}
    </HStack>
  );
}
