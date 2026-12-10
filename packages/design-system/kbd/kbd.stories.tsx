import type { Meta, StoryObj } from '@storybook/react-vite';
import { Kbd } from './kbd';
import { Grid, Text } from '../primitives';

const meta = {
  title: 'Components/Kbd',
  component: Kbd,
  args: { children: '⌘K' },
} satisfies Meta<typeof Kbd>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Shortcuts: Story = {
  render: () => (
    <Grid
      as="dl"
      variant="body"
      tone="secondary"
      align="center"
      gapX="6"
      gapY="2"
      className="w-fit grid-cols-[auto_auto]"
    >
      <Text as="dt">Search</Text>
      <Text as="dd">
        <Kbd>⌘K</Kbd>
      </Text>
      <Text as="dt">Next day</Text>
      <Text as="dd">
        <Kbd>J</Kbd>
      </Text>
      <Text as="dt">Previous day</Text>
      <Text as="dd">
        <Kbd>K</Kbd>
      </Text>
      <Text as="dt">Today</Text>
      <Text as="dd">
        <Kbd>T</Kbd>
      </Text>
    </Grid>
  ),
};
