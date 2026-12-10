import type { Meta, StoryObj } from '@storybook/react-vite';
import { MINUTE_MS } from 'utils/date-time';
import { RelativeTime } from './relative-time';
import { Box } from '../primitives';

function getIsoAgo(minutes: number): string {
  return new Date(Date.now() - minutes * MINUTE_MS).toISOString();
}

const meta = {
  title: 'Components/RelativeTime',
  component: RelativeTime,
  args: { iso: getIsoAgo(5), isFocusable: true },
} satisfies Meta<typeof RelativeTime>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Earlier: Story = {
  render: args => (
    <Box as="ul" variant="body" tone="fg" className="space-y-1">
      {[0, 3, 90, 60 * 26, 60 * 24 * 40].map(minutes => (
        <Box as="li" key={minutes}>
          <RelativeTime {...args} iso={getIsoAgo(minutes)} />
        </Box>
      ))}
    </Box>
  ),
};

export const Missing: Story = {
  args: { iso: null },
};

export const WithoutTooltip: Story = {
  args: { hasTooltip: false, isFocusable: false },
};
