import { useState, type ReactNode } from 'react';
import { SegmentedControl } from 'design-system';
import { Box, Grid, Text, VStack } from 'design-system/primitives';
import { CopyPromptButton } from './copy-button';
import {
  CommandBlock,
  CommandPill,
  INIT_COMMAND,
  PromptPreview,
  ROUTINE_FILE,
  SERVE_COMMAND,
  StepNumber,
} from './get-started-parts';

export const GET_STARTED_ID = 'get-started';

interface Step {
  title: string;
  text: ReactNode;
  detail?: ReactNode;
}

interface SetupWay {
  label: string;
  steps: Step[];
}

const WAYS: SetupWay[] = [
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
            One markdown file in <Text as="strong">routines/</Text>: its settings on top, its task
            below.
          </>
        ),
        detail: (
          <CommandBlock title="routines/umbrella.md" copyText={ROUTINE_FILE}>
            {ROUTINE_FILE}
          </CommandBlock>
        ),
      },
      {
        title: 'Start it',
        text: (
          <>
            The dashboard opens at <Text as="strong">localhost:7433</Text>.{' '}
            <Text as="strong">npx kombinat install</Text> keeps it running after reboots.
          </>
        ),
        detail: <CommandPill command={SERVE_COMMAND} />,
      },
    ],
  },
];

interface StepItemProps {
  step: Step;
  number: number;
  isLast: boolean;
}

// A numbered step, joined to the next one by a thin line under its number.
function StepItem({ step, number, isLast }: StepItemProps) {
  return (
    <Grid as="li" gapX="4" className="relative grid-cols-[auto_minmax(0,1fr)] pb-8 last:pb-0">
      {!isLast && (
        <Box aria-hidden="true" className="absolute top-9 bottom-1 left-3.5 w-px bg-line-faint" />
      )}
      <StepNumber>{number}</StepNumber>
      <VStack align="start" gap="3" className="min-w-0 pt-0.5">
        <VStack gap="1">
          <Text variant="body" tone="fg" weight="medium">
            {step.title}
          </Text>
          <Text
            as="p"
            variant="body-sm"
            tone="secondary"
            className="max-w-[52ch] [&_strong]:font-medium [&_strong]:text-fg"
          >
            {step.text}
          </Text>
        </VStack>
        {step.detail && <Box className="w-full max-w-full">{step.detail}</Box>}
      </VStack>
    </Grid>
  );
}

// The last section of the home page, which the hero's first button scrolls to: the same three
// steps for an agent to follow or to type in a terminal.
export function GetStarted() {
  const [wayIndex, setWayIndex] = useState(0);
  const steps = WAYS[wayIndex]?.steps ?? [];
  return (
    <Box
      as="section"
      id={GET_STARTED_ID}
      aria-labelledby={`${GET_STARTED_ID}-title`}
      className="mx-auto w-full max-w-page scroll-mt-20 px-4 pt-16 sm:px-6 sm:pt-20"
    >
      <Grid gap="10" className="lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-16">
        <VStack align="start" gap="6">
          <VStack gap="3">
            <Text as="h2" id={`${GET_STARTED_ID}-title`} variant="display">
              Get started
            </Text>
            <Text variant="body" tone="secondary" className="max-w-[40ch] text-pretty">
              Free and open source. You need Node 24 and Claude Code or Codex, logged in.
            </Text>
          </VStack>
          <SegmentedControl.Root aria-label="How to set it up">
            {WAYS.map((way, index) => (
              <SegmentedControl.Item
                key={way.label}
                isSelected={index === wayIndex}
                onClick={() => setWayIndex(index)}
              >
                {way.label}
              </SegmentedControl.Item>
            ))}
          </SegmentedControl.Root>
        </VStack>
        <VStack as="ol" gap="0">
          {steps.map((step, index) => (
            <StepItem
              key={step.title}
              step={step}
              number={index + 1}
              isLast={index === steps.length - 1}
            />
          ))}
        </VStack>
      </Grid>
    </Box>
  );
}
