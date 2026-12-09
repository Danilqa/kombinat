import type { Meta, StoryObj } from '@storybook/react-vite';
import { Textarea } from './textarea';

const meta = {
  title: 'Components/Textarea',
  component: Textarea,
  args: {
    placeholder: 'Ask a follow-up question',
    'aria-label': 'Message',
    rows: 3,
    variant: 'body',
    isMono: false,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['body', 'body-sm-relaxed'] },
    isMono: { control: 'boolean' },
  },
  decorators: [
    Story => (
      <div className="max-w-md rounded-lg border border-line p-3">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Textarea>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Prompt: Story = {
  args: {
    variant: 'body-sm-relaxed',
    isMono: true,
    rows: 6,
    defaultValue:
      'Find flaky end-to-end tests in the last 20 CI runs and open one pull request per fix.',
  },
};
