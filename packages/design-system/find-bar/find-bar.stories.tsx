import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ComponentProps } from 'react';
import { FindBar } from './find-bar';

const MATCHES = 3;

interface FindBarWithStateProps extends ComponentProps<typeof FindBar> {}

function FindBarWithState(props: FindBarWithStateProps) {
  const [value, setValue] = useState(props.value);
  const [current, setCurrent] = useState(props.current);
  return (
    <FindBar
      {...props}
      value={value}
      current={current}
      onValueChange={setValue}
      onMove={step => setCurrent(index => (index + step + MATCHES) % MATCHES)}
      onClose={() => setValue('')}
    />
  );
}

const meta = {
  title: 'Components/FindBar',
  component: FindBar,
  args: {
    label: 'Search the transcript',
    value: '',
    matchCount: null,
    current: 0,
    onValueChange: () => undefined,
    onMove: () => undefined,
    onClose: () => undefined,
  },
  render: args => <FindBarWithState {...args} />,
} satisfies Meta<typeof FindBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const WithMatches: Story = {
  args: { value: 'checkout', matchCount: MATCHES },
};

export const NoMatches: Story = {
  args: { value: 'checkout failed', matchCount: 0 },
};
