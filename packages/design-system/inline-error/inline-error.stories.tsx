import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../button';
import { InlineError } from './inline-error';
import { HStack } from '../primitives';

const meta = {
  title: 'Components/InlineError',
  component: InlineError,
  args: { message: 'The routine is already running.' },
} satisfies Meta<typeof InlineError>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const BesideButtons: Story = {
  args: {
    message: 'Could not start the run: the daemon did not answer within 10 seconds.',
  },
  render: args => (
    <HStack align="center" justify="end" gap="2" className="max-w-xl">
      <InlineError {...args} />
      <Button variant="tertiary" size="small">
        Cancel
      </Button>
      <Button size="small">Run</Button>
    </HStack>
  ),
};
