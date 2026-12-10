import type { Meta, StoryObj } from '@storybook/react-vite';
import { PingingStatusDot, StatusDot } from './status-dot';
import { HStack, Box } from '../primitives';

const TONES = ['positive', 'negative', 'warning', 'info', 'ghost'] as const;

const meta = {
  title: 'Components/StatusDot',
  component: StatusDot,
  subcomponents: { PingingStatusDot },
  args: { tone: 'positive' },
  argTypes: { tone: { control: 'select', options: TONES } },
  decorators: [
    Story => (
      <HStack>
        <Story />
      </HStack>
    ),
  ],
} satisfies Meta<typeof StatusDot>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Tones: Story = {
  render: () => (
    <Box as="ul" variant="body" tone="fg" className="space-y-2">
      {TONES.map(tone => (
        <HStack key={tone} as="li" align="center" gap="2">
          <StatusDot tone={tone} />
          {tone}
        </HStack>
      ))}
    </Box>
  ),
};

export const LowercaseAligned: Story = {
  render: () => (
    <HStack variant="body" weight="medium" tone="fg" align="center" gap="3">
      <StatusDot tone="info" isLowercaseAligned />
      post-release-monitoring
    </HStack>
  ),
};

export const Pinging: Story = {
  render: () => (
    <HStack variant="body" tone="fg" align="center" gap="2">
      <PingingStatusDot tone="info" isPinging />
      Running
    </HStack>
  ),
};
