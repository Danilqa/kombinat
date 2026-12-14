import type { ReactNode } from 'react';
import { Text, VStack } from 'design-system/primitives';
import { CommandBlock } from './command-block';
import { CommandPill } from './command-pill';
import { INIT_COMMAND, ROUTINE_FILE, SERVE_COMMAND } from './constants';
import { CopyPromptButton } from './copy-prompt-button';
import { PromptPreview } from './prompt-preview';

export interface Step {
  title: string;
  text: ReactNode;
  detail?: ReactNode;
}

interface SetupWay {
  label: string;
  steps: Step[];
}

export const WAYS: SetupWay[] = [
  {
    label: 'With your agent',
    steps: [
      {
        title: 'Copy the prompt',
        text: 'It walks your agent through the install and your first routine.',
        detail: (
          <VStack align="start" gap="3">
            <PromptPreview />
            <CopyPromptButton />
          </VStack>
        ),
      },
      {
        title: 'Paste it into Claude Code or Codex',
        text: 'It checks Node, creates the folder and asks before it runs anything in the background.',
      },
      {
        title: 'Say what to automate',
        text: 'No idea yet? It offers a routine that tells you each weekday morning whether to take an umbrella.',
      },
    ],
  },
  {
    label: 'In the terminal',
    steps: [
      {
        title: 'Create a folder',
        text: 'Kombinat comes with a few example routines.',
        detail: <CommandPill command={INIT_COMMAND} />,
      },
      {
        title: 'Write a routine',
        text: (
          <>
            One markdown file in{' '}
            <Text as="strong" tone="fg" weight="medium">
              routines/
            </Text>
            : its settings on top, its task below.
          </>
        ),
        detail: <CommandBlock title="routines/umbrella.md" code={ROUTINE_FILE} />,
      },
      {
        title: 'Start it',
        text: (
          <>
            The dashboard opens at{' '}
            <Text as="strong" tone="fg" weight="medium">
              localhost:7433
            </Text>
            .{' '}
            <Text as="strong" tone="fg" weight="medium">
              npx kombinat install
            </Text>{' '}
            keeps it running after reboots.
          </>
        ),
        detail: <CommandPill command={SERVE_COMMAND} />,
      },
    ],
  },
];
