import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input } from './input';
import { Box, HStack } from '../primitives';

const meta = {
  title: 'Components/Input',
  component: Input,
  args: { placeholder: '~/code/my-app', isMono: false, 'aria-label': 'Working directory' },
  argTypes: {
    isMono: { control: 'boolean' },
    look: { control: 'inline-radio', options: ['field', 'bare'] },
    variant: { control: 'inline-radio', options: ['body', 'body-sm'] },
  },
  decorators: [
    Story => (
      <Box className="max-w-xs">
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Mono: Story = {
  args: { isMono: true, defaultValue: 'weekly-report' },
};

export const Invalid: Story = {
  args: { isMono: true, defaultValue: 'Weekly report', 'aria-invalid': true },
};

export const Bare: Story = {
  args: { look: 'bare', variant: 'body', placeholder: 'Search the transcript' },
  decorators: [
    Story => (
      <HStack radius="md" borderSide="all" border="default" align="center" className="h-9 px-2.5">
        <Story />
      </HStack>
    ),
  ],
};
