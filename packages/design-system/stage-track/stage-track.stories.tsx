import type { Meta, StoryObj } from '@storybook/react-vite';
import { StageTrack } from './stage-track';
import { HStack, Text, VStack } from '../primitives';

const meta = {
  title: 'Components/StageTrack',
  component: StageTrack,
  args: {
    label: 'Stage 3 of 6',
    stages: 6,
    current: 2,
    tone: 'warning',
  },
} satisfies Meta<typeof StageTrack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const EXAMPLES = [
  { name: 'Waits for you at stage 2', current: 1, start: 0, tone: 'warning' },
  { name: 'Works at stage 3', current: 2, start: 0, tone: 'info' },
  { name: 'Done at the last stage', current: 5, start: 0, tone: 'positive' },
  { name: 'Started at stage 3, done', current: 5, start: 2, tone: 'positive' },
  { name: 'Declined at stage 2', current: 1, start: 0, tone: 'ghost' },
] as const;

export const AllVariants: Story = {
  render: () => (
    <VStack gap="3">
      {EXAMPLES.map(({ name, current, start, tone }) => (
        <HStack key={name} align="center" gap="3">
          <StageTrack label={name} stages={6} current={current} start={start} tone={tone} />
          <Text variant="body-sm" tone="muted">
            {name}
          </Text>
        </HStack>
      ))}
    </VStack>
  ),
};
