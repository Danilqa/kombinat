import type { Meta, StoryObj } from '@storybook/react-vite';
import { Select } from './select';
import { Box } from '../primitives';

const meta = {
  title: 'Components/Select',
  component: Select,
  args: { isMono: true, 'aria-label': 'Agent', defaultValue: 'claude' },
  argTypes: { isMono: { control: 'boolean' } },
  decorators: [
    Story => (
      <Box className="max-w-xs">
        <Story />
      </Box>
    ),
  ],
  render: args => (
    <Select {...args}>
      <option value="claude">Claude Code</option>
      <option value="codex">Codex</option>
    </Select>
  ),
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
