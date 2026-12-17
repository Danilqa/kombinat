import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '../badge';
import { Button } from '../button';
import * as Card from './card';
import { HStack, Box, Text, VStack } from '../primitives';

const meta = {
  title: 'Components/Card',
  component: Card.Root,
  args: { surface: 'default', padding: 'medium', hasFocusBorder: false },
  argTypes: {
    surface: { control: 'inline-radio', options: ['default', 'sunken'] },
    padding: { control: 'inline-radio', options: ['none', 'small', 'medium', 'large'] },
    hasFocusBorder: { control: 'boolean' },
  },
} satisfies Meta<typeof Card.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: args => (
    <Card.Root {...args} className="max-w-md gap-4">
      <HStack align="start" justify="between" gap="4">
        <Box>
          <Text as="h3" variant="title-sm" tone="fg">
            Weekly report
          </Text>
          <Text as="p" variant="body" tone="muted">
            Every Monday at 09:00
          </Text>
        </Box>
        <Badge variant="positive">Active</Badge>
      </HStack>
      <Text as="p" variant="body" tone="prose">
        Sums up the merged pull requests of the week and posts them to the team channel.
      </Text>
      <HStack justify="end" gap="2">
        <Button variant="tertiary" size="small">
          Pause
        </Button>
        <Button size="small">Run now</Button>
      </HStack>
    </Card.Root>
  ),
};

export const Paddings: Story = {
  render: () => (
    <VStack gap="3" className="max-w-md">
      {(['none', 'small', 'medium', 'large'] as const).map(padding => (
        <Card.Root key={padding} padding={padding}>
          <Text as="p" variant="body" tone="prose">
            padding=&quot;{padding}&quot;
          </Text>
        </Card.Root>
      ))}
    </VStack>
  ),
};

export const Surfaces: Story = {
  render: () => (
    <VStack gap="3" className="max-w-md">
      {(['default', 'sunken'] as const).map(surface => (
        <Card.Root key={surface} surface={surface} padding="small">
          <Text as="p" variant="body" tone="prose">
            surface=&quot;{surface}&quot;
          </Text>
        </Card.Root>
      ))}
    </VStack>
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
