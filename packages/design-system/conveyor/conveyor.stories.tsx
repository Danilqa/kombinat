import type { Meta, StoryObj } from '@storybook/react-vite';
import { CalendarClock, GitMerge, Hourglass, Inbox, Link, RotateCcw, Webhook } from 'lucide-react';
import { Conveyor } from './conveyor';

const meta = {
  title: 'Components/Conveyor',
  component: Conveyor,
  args: {
    label: 'Features',
    items: [
      { icon: GitMerge, label: 'Routines in git' },
      { icon: CalendarClock, label: 'Cron schedules' },
      { icon: Webhook, label: 'Webhooks' },
      { icon: Link, label: 'Chains' },
      { icon: RotateCcw, label: 'Retries' },
      { icon: Hourglass, label: 'Waits out limits' },
      { icon: Inbox, label: 'Inbox' },
    ],
  },
  render: args => <Conveyor {...args} className="max-w-xl" />,
} satisfies Meta<typeof Conveyor>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
