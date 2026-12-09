import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '../badge';
import { Button } from '../button';
import * as Card from './card';

const meta = {
  title: 'Components/Card',
  component: Card.Root,
  args: { padding: 'medium', hasFocusBorder: false },
  argTypes: {
    padding: { control: 'inline-radio', options: ['none', 'small', 'medium', 'large'] },
    hasFocusBorder: { control: 'boolean' },
  },
} satisfies Meta<typeof Card.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: args => (
    <Card.Root {...args} className="max-w-md gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-title-sm text-fg">Weekly report</h3>
          <p className="text-body text-fg-muted">Every Monday at 09:00</p>
        </div>
        <Badge variant="positive">Active</Badge>
      </div>
      <p className="text-body text-fg-prose">
        Sums up the merged pull requests of the week and posts them to the team channel.
      </p>
      <div className="flex justify-end gap-2">
        <Button variant="tertiary" size="small">
          Pause
        </Button>
        <Button size="small">Run now</Button>
      </div>
    </Card.Root>
  ),
};

export const Paddings: Story = {
  render: () => (
    <div className="flex max-w-md flex-col gap-3">
      {(['none', 'small', 'medium', 'large'] as const).map(padding => (
        <Card.Root key={padding} padding={padding}>
          <p className="text-body text-fg-prose">padding=&quot;{padding}&quot;</p>
        </Card.Root>
      ))}
    </div>
  ),
};

export const FocusBorder: Story = {
  render: () => (
    <Card.Root padding="small" hasFocusBorder className="max-w-md">
      <textarea
        aria-label="Prompt"
        placeholder="Focus here and the border gets stronger"
        className="resize-none bg-transparent text-body text-fg placeholder:text-fg-muted focus-visible:shadow-none"
      />
    </Card.Root>
  ),
};
