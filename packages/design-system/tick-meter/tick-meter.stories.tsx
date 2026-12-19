import type { Meta, StoryObj } from '@storybook/react-vite';
import { TickMeter } from './tick-meter';
import { Box, VStack } from '../primitives';

const meta = {
  title: 'Components/TickMeter',
  component: TickMeter,
  args: { value: 0.29 },
  argTypes: { value: { control: { type: 'range', min: 0, max: 1, step: 0.01 } } },
  decorators: [
    Story => (
      <Box className="w-48">
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof TickMeter>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Values: Story = {
  render: () => (
    <VStack gap="3">
      {[0, 0.01, 0.29, 0.6, 1].map(value => (
        <TickMeter key={value} value={value} />
      ))}
    </VStack>
  ),
};
