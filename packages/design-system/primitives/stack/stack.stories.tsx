import type { Meta, StoryObj } from '@storybook/react-vite';
import { Box } from '../box';
import { Text } from '../text';
import { HStack } from './h-stack';
import { VStack } from './v-stack';

const GAPS = ['0', '0.5', '1', '1.5', '2', '2.5', '3', '4', '5', '6', '8', '10', '12'] as const;

interface ItemProps {
  label: string;
}

function Item({ label }: ItemProps) {
  return (
    <Box surface="raised" border="default" borderSide="all" radius="md" className="px-3 py-2">
      <Text variant="body-sm">{label}</Text>
    </Box>
  );
}

const meta = {
  title: 'Primitives/Stack',
  component: HStack,
  args: { gap: '2', align: 'center' },
  argTypes: {
    gap: { control: 'select', options: GAPS },
    align: { control: 'inline-radio', options: ['start', 'center', 'end', 'baseline', 'stretch'] },
    justify: { control: 'inline-radio', options: ['start', 'center', 'end', 'between'] },
    isWrapping: { control: 'boolean' },
  },
  render: args => (
    <HStack {...args}>
      <Item label="Schedule" />
      <Item label="Run now" />
      <Item label="Edit prompt" />
    </HStack>
  ),
} satisfies Meta<typeof HStack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};

export const Vertical: Story = {
  render: () => (
    <VStack gap="2" className="max-w-xs">
      <Item label="Schedule" />
      <Item label="Run now" />
      <Item label="Edit prompt" />
    </VStack>
  ),
};

export const Gaps: Story = {
  render: () => (
    <VStack gap="3">
      {GAPS.map(gap => (
        <HStack key={gap} gap="4" align="center">
          <Text variant="body-sm" font="mono" tone="muted" className="w-8">
            {gap}
          </Text>
          <HStack gap={gap}>
            <Box surface="fg-muted" radius="xs" className="size-4" />
            <Box surface="fg-muted" radius="xs" className="size-4" />
            <Box surface="fg-muted" radius="xs" className="size-4" />
          </HStack>
        </HStack>
      ))}
    </VStack>
  ),
};

export const SpaceBetween: Story = {
  render: () => (
    <HStack justify="between" align="center" className="max-w-md">
      <Text weight="medium">Routines</Text>
      <Item label="Add routine" />
    </HStack>
  ),
};
