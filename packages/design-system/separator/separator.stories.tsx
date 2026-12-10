import type { Meta, StoryObj } from '@storybook/react-vite';
import { Separator } from './separator';
import { Box, Text, HStack } from '../primitives';

const meta = {
  title: 'Components/Separator',
  component: Separator,
  args: { orientation: 'horizontal' },
  argTypes: { orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] } },
} satisfies Meta<typeof Separator>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  render: args => (
    <Box variant="body" tone="fg" className="max-w-sm space-y-3">
      <Text as="p">Routines</Text>
      <Separator {...args} />
      <Text as="p">Runs</Text>
    </Box>
  ),
};

export const Vertical: Story = {
  args: { orientation: 'vertical' },
  render: args => (
    <HStack variant="body" tone="fg" align="center" gap="3" className="h-5">
      <Text>Routines</Text>
      <Separator {...args} />
      <Text>Runs</Text>
      <Separator {...args} />
      <Text>Inbox</Text>
    </HStack>
  ),
};
