import type { Meta, StoryObj } from '@storybook/react-vite';
import { VStack } from '../stack';
import { Text } from './text';

const VARIANTS = [
  'display',
  'title-lg',
  'title-md',
  'title-sm',
  'body',
  'body-sm',
  'body-sm-relaxed',
  'caption',
  'nav',
  'nav-sm',
  'eyebrow',
] as const;

const TONES = [
  'fg',
  'prose',
  'secondary',
  'muted',
  'positive',
  'negative',
  'warning',
  'info',
] as const;

const meta = {
  title: 'Primitives/Text',
  component: Text,
  args: { children: 'Fix flaky end-to-end tests', variant: 'body', tone: 'fg' },
  argTypes: {
    variant: { control: 'select', options: VARIANTS },
    tone: { control: 'select', options: TONES },
    weight: { control: 'inline-radio', options: ['normal', 'medium', 'semibold'] },
    font: { control: 'inline-radio', options: ['sans', 'mono'] },
  },
} satisfies Meta<typeof Text>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <VStack gap="3">
      {VARIANTS.map(variant => (
        <Text key={variant} variant={variant}>
          {variant}
        </Text>
      ))}
    </VStack>
  ),
};

export const Tones: Story = {
  render: () => (
    <VStack gap="2">
      {TONES.map(tone => (
        <Text key={tone} tone={tone}>
          {tone}
        </Text>
      ))}
    </VStack>
  ),
};

export const AsHeading: Story = {
  render: () => (
    <Text as="h2" variant="title-md" weight="semibold">
      Routines
    </Text>
  ),
};
