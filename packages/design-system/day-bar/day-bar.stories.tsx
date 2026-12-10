import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card } from '../card';
import { DayBar } from './day-bar';
import { HStack } from '../primitives';

const WEEK = [
  { day: 'Mon', succeeded: 8, failed: 1 },
  { day: 'Tue', succeeded: 12, failed: 0 },
  { day: 'Wed', succeeded: 5, failed: 3 },
  { day: 'Thu', succeeded: 0, failed: 0 },
  { day: 'Fri', succeeded: 14, failed: 2 },
  { day: 'Sat', succeeded: 3, failed: 0 },
  { day: 'Sun', succeeded: 6, failed: 1 },
];

const MAX_TOTAL = Math.max(...WEEK.map(({ succeeded, failed }) => succeeded + failed));

const meta = {
  title: 'Components/DayBar',
  component: DayBar,
  args: {
    label: 'Fri: 14 succeeded, 2 failed',
    segments: [
      { value: 14, tone: 'faint' },
      { value: 2, tone: 'negative' },
    ],
    maxTotal: 16,
    caption: 'Fri',
  },
  render: args => (
    <HStack as="ol" className="w-16">
      <DayBar {...args} />
    </HStack>
  ),
} satisfies Meta<typeof DayBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = {
  args: { label: 'Thu: no runs', segments: [], caption: 'Thu' },
};

export const Week: Story = {
  decorators: [
    Story => (
      <Card.Root padding="small" className="max-w-md">
        <Story />
      </Card.Root>
    ),
  ],
  render: () => (
    <HStack aria-label="Runs per day" as="ol" gap="2">
      {WEEK.map(({ day, succeeded, failed }) => (
        <DayBar
          key={day}
          label={`${day}: ${succeeded} succeeded, ${failed} failed`}
          segments={[
            { value: succeeded, tone: 'faint' },
            { value: failed, tone: 'negative' },
          ]}
          maxTotal={MAX_TOTAL}
          caption={day}
          size="large"
        />
      ))}
    </HStack>
  ),
};

export const Sizes: Story = {
  render: () => (
    <HStack aria-label="Day bar sizes" as="ol" align="end" gap="4" className="w-60">
      {(['small', 'medium', 'large'] as const).map(size => (
        <DayBar
          key={size}
          label={`${size}: 12 runs, 2 failed`}
          segments={[
            { value: 2, tone: 'negative' },
            { value: 10, tone: 'strong' },
          ]}
          maxTotal={12}
          caption={size}
          size={size}
        />
      ))}
    </HStack>
  ),
};
