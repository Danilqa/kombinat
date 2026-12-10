import type { Meta, StoryObj } from '@storybook/react-vite';
import { StageTrack } from './stage-track';
import { HStack, Text, VStack } from '../primitives';

const meta = {
  title: 'Components/StageTrack',
  component: StageTrack,
  args: {
    label: 'Stage 3 of 5',
    segments: ['positive', 'positive', 'warning', 'strong', 'strong'],
  },
} satisfies Meta<typeof StageTrack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const EXAMPLES = [
  {
    name: 'Waits for you at stage 2',
    segments: ['positive', 'warning', 'strong', 'strong'],
  },
  {
    name: 'Works at stage 3',
    segments: ['positive', 'positive', 'info', 'strong'],
  },
  {
    name: 'Started at stage 2, done',
    segments: ['faint', 'positive', 'positive', 'positive'],
  },
  {
    name: 'Declined at stage 2',
    segments: ['positive', 'ghost', 'strong', 'strong'],
  },
] as const;

export const AllVariants: Story = {
  render: () => (
    <VStack gap="3">
      {EXAMPLES.map(({ name, segments }) => (
        <HStack key={name} align="center" gap="3">
          <StageTrack label={name} segments={[...segments]} />
          <Text variant="body-sm" tone="muted">
            {name}
          </Text>
        </HStack>
      ))}
    </VStack>
  ),
};
