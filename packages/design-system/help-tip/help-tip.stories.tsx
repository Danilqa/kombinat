import type { Meta, StoryObj } from '@storybook/react-vite';
import { HelpTip } from './help-tip';

const meta = {
  title: 'Components/HelpTip',
  component: HelpTip,
  args: {
    label: 'Run on another account',
    children: 'To run a routine on another account, add account: <name> to it.',
  },
} satisfies Meta<typeof HelpTip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: args => (
    <p className="text-body text-fg-secondary">
      Claude, weekly limit
      <HelpTip {...args} className="ml-1.5" />
    </p>
  ),
};
