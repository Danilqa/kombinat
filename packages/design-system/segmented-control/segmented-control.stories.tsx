import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import * as SegmentedControl from './segmented-control';

const meta = {
  title: 'Components/SegmentedControl',
  component: SegmentedControl.Root,
  subcomponents: { 'SegmentedControl.Item': SegmentedControl.Item },
} satisfies Meta<typeof SegmentedControl.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

const VIEWS = ['Week', 'Day'];

function CalendarViews() {
  const [view, setView] = useState('Week');
  return (
    <SegmentedControl.Root aria-label="Calendar view">
      {VIEWS.map(option => (
        <SegmentedControl.Item
          key={option}
          isSelected={option === view}
          onClick={() => setView(option)}
        >
          {option}
        </SegmentedControl.Item>
      ))}
    </SegmentedControl.Root>
  );
}

export const Default: Story = {
  render: () => <CalendarViews />,
};
