import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ComponentProps } from 'react';
import { PromptEditor } from './prompt-editor';
import { Box, Text } from '../primitives';

interface PromptEditorWithStateProps extends ComponentProps<typeof PromptEditor> {}

function PromptEditorWithState(props: PromptEditorWithStateProps) {
  const [value, setValue] = useState(props.value);
  return (
    <Box as="form" className="max-w-2xl" onSubmit={event => event.preventDefault()}>
      <PromptEditor {...props} value={value} onChange={setValue} />
    </Box>
  );
}

const meta = {
  title: 'Components/PromptEditor',
  component: PromptEditor,
  args: {
    value: 'Find flaky end-to-end tests in the last 20 CI runs and open one pull request per fix.',
    label: 'Prompt',
    submitLabel: 'run',
    onChange: () => undefined,
  },
  render: args => <PromptEditorWithState {...args} />,
} satisfies Meta<typeof PromptEditor>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithHeaderAndFooter: Story = {
  args: {
    header: <Text className="min-w-0 truncate">~/code/shop</Text>,
    footer: <Text className="min-w-0 truncate">routines/fix-e2e-tests.md</Text>,
  },
};

export const Notes: Story = {
  args: {
    value: '',
    label: 'Notes',
    submitLabel: 'save',
    placeholder: 'What should the next run know? Such as what to skip or where to start.',
  },
};
