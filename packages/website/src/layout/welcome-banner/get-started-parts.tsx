import type { ReactNode } from 'react';
import { Box, HStack, Text } from 'design-system/primitives';
import { CopyIconButton } from './copy-button';
import { INSTALL_PROMPT } from './install-prompt';

export const INIT_COMMAND = 'npx kombinat init my-routines';
export const SERVE_COMMAND = 'cd my-routines && npx kombinat serve';
export const ROUTINE_FILE = `---
name: umbrella
schedule: '0 8 * * 1-5'
agent: claude
---
Do I need an umbrella today?`;

interface CommandPillProps {
  command: string;
}

// One command in a pill of glass, with a button that copies it.
export function CommandPill({ command }: CommandPillProps) {
  return (
    <HStack
      align="center"
      gap="1.5"
      className="max-w-full rounded-full border border-line bg-glass py-1 pr-1 pl-3 font-mono text-caption text-fg backdrop-blur-sm sm:pl-4 sm:text-body-sm"
    >
      <Text className="min-w-0 scrollbar-none overflow-x-auto whitespace-nowrap">
        <Text className="text-fg-faint">$ </Text>
        {command}
      </Text>
      <CopyIconButton text={command} label={`Copy ${command}`} />
    </HStack>
  );
}

interface CommandBlockProps {
  title: string;
  copyText: string;
  children: ReactNode;
}

// A panel of code with its name on top and a button that copies it.
export function CommandBlock({ title, copyText, children }: CommandBlockProps) {
  return (
    <Box
      as="figure"
      className="overflow-hidden rounded-xl border border-line bg-glass backdrop-blur-sm"
    >
      <Text
        as="figcaption"
        className="block border-b border-line-faint py-1 pr-1 pl-4 font-mono text-caption text-fg-muted"
      >
        <HStack align="center" justify="between">
          {title}
          <CopyIconButton text={copyText} label={`Copy ${title}`} />
        </HStack>
      </Text>
      <Text
        as="pre"
        className="overflow-x-auto px-4 py-3 font-mono text-body-sm whitespace-pre text-fg-prose"
      >
        {children}
      </Text>
    </Box>
  );
}

// The start of the prompt, fading out, so a reader sees what an agent will be asked.
export function PromptPreview() {
  return (
    <Text
      as="pre"
      className="max-h-44 overflow-hidden rounded-xl border border-line bg-glass mask-b-from-30% p-4 font-mono text-caption whitespace-pre-wrap text-fg-secondary backdrop-blur-sm"
    >
      {INSTALL_PROMPT}
    </Text>
  );
}

interface StepNumberProps {
  children: ReactNode;
}

export function StepNumber({ children }: StepNumberProps) {
  return (
    <Text className="grid size-7 shrink-0 place-items-center rounded-full border border-line-strong bg-page font-mono text-caption text-fg-muted">
      {children}
    </Text>
  );
}
