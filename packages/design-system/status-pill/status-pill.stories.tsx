import type { Meta, StoryObj } from '@storybook/react-vite';
import { Gauge } from 'lucide-react';
import { Icon } from '../icon';
import { PingingStatusDot } from '../status-dot';
import { StatusPill } from './status-pill';

const meta = {
  title: 'Components/StatusPill',
  component: StatusPill,
  args: { tone: 'muted' },
  argTypes: { tone: { control: 'inline-radio', options: ['muted', 'warning'] } },
} satisfies Meta<typeof StatusPill>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: args => (
    <StatusPill {...args} className="gap-2">
      <PingingStatusDot aria-hidden="true" tone="positive" isPinging />2 of 2 running
    </StatusPill>
  ),
};

export const Warning: Story = {
  render: () => (
    <StatusPill tone="warning">
      <Icon icon={Gauge} size="sm" className="shrink-0" />
      Claude 7% left
    </StatusPill>
  ),
};
