import type { Meta, StoryObj } from '@storybook/react-vite';
import { BrandMark } from './brand-mark';
import { HStack } from '../primitives';

const meta = {
  title: 'Components/BrandMark',
  component: BrandMark,
} satisfies Meta<typeof BrandMark>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Large: Story = {
  args: { className: 'size-16' },
};

export const Still: Story = {
  args: { isStill: true, className: 'size-16' },
};

export const WithName: Story = {
  render: () => (
    <HStack variant="title-md" tone="fg" align="center" gap="2">
      <BrandMark />
      Kombinat
    </HStack>
  ),
};
