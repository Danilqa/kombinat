import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, waitFor } from 'storybook/test';
import { Badge } from '../badge';
import { Button } from '../button';
import { Box, HStack, Text, VStack } from '../primitives';
import * as WheelNav from './wheel-nav';

interface Release {
  version: string;
  date: string;
}

const RELEASES: Release[] = [
  { version: '0.13.1', date: '9 Dec 2026' },
  { version: '0.13.0', date: '9 Dec 2026' },
  { version: '0.12.0', date: '6 Dec 2026' },
  { version: '0.11.0', date: '27 Nov 2026' },
  { version: '0.10.0', date: '25 Nov 2026' },
  { version: '0.9.0', date: '21 Nov 2026' },
  { version: '0.8.0', date: '20 Nov 2026' },
  { version: '0.7.0', date: '20 Nov 2026' },
  { version: '0.6.0', date: '18 Nov 2026' },
  { version: '0.5.1', date: '16 Nov 2026' },
  { version: '0.5.0', date: '15 Nov 2026' },
  { version: '0.4.0', date: '14 Nov 2026' },
];

const LONG_RELEASES: Release[] = Array.from({ length: 40 }, (_, index) => ({
  version: `1.${39 - index}.0`,
  date: `${(index % 28) + 1} Oct 2026`,
}));

interface ReleaseRowsProps {
  releases: Release[];
  onSelect?: (index: number) => void;
}

function ReleaseRows({ releases, onSelect }: ReleaseRowsProps) {
  return (
    <WheelNav.List>
      {releases.map(({ version, date }, index) => (
        <WheelNav.Item key={version} index={index} onClick={() => onSelect?.(index)}>
          <Text isNumeric className="min-w-12">
            {version}
          </Text>
          <Text isNumeric>{date}</Text>
          {index === 0 && (
            <Badge variant="positive" size="small">
              Latest
            </Badge>
          )}
        </WheelNav.Item>
      ))}
    </WheelNav.List>
  );
}

const meta = {
  title: 'Components/WheelNav',
  component: WheelNav.Root,
  subcomponents: { 'WheelNav.List': WheelNav.List, 'WheelNav.Item': WheelNav.Item },
  args: { current: 4, 'aria-label': 'Releases' },
  argTypes: { current: { control: { type: 'number', min: 0, max: RELEASES.length - 1 } } },
} satisfies Meta<typeof WheelNav.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

function countFocusableRows(buttons: HTMLElement[]): number {
  return buttons.filter(button => button.tabIndex === 0).length;
}

function toFocusableRowsCheck(count: number): NonNullable<Story['play']> {
  return async ({ canvas }) => {
    await waitFor(() => expect(countFocusableRows(canvas.getAllByRole('button'))).toBe(count));
  };
}

export const Default: Story = {
  render: args => (
    <Box className="h-112 w-60">
      <WheelNav.Root {...args}>
        <ReleaseRows releases={RELEASES} />
      </WheelNav.Root>
    </Box>
  ),
  play: toFocusableRowsCheck(5),
};

export const AtTheStart: Story = {
  ...Default,
  args: { current: 0 },
  play: toFocusableRowsCheck(3),
};

export const AtTheEnd: Story = {
  ...Default,
  args: { current: RELEASES.length - 1 },
  play: toFocusableRowsCheck(3),
};

export const LongList: Story = {
  args: { current: 20 },
  render: args => (
    <Box className="h-112 w-60">
      <WheelNav.Root {...args}>
        <ReleaseRows releases={LONG_RELEASES} />
      </WheelNav.Root>
    </Box>
  ),
};

export const ShortSpace: Story = {
  render: args => (
    <Box className="h-48 w-60">
      <WheelNav.Root {...args}>
        <ReleaseRows releases={RELEASES} />
      </WheelNav.Root>
    </Box>
  ),
  play: toFocusableRowsCheck(1),
};

function InteractiveWheel() {
  const [current, setCurrent] = useState(0);
  return (
    <VStack gap="4" className="w-60">
      <HStack gap="2">
        <Button
          variant="secondary"
          size="small"
          disabled={current === 0}
          onClick={() => setCurrent(current - 1)}
        >
          Newer
        </Button>
        <Button
          variant="secondary"
          size="small"
          disabled={current === RELEASES.length - 1}
          onClick={() => setCurrent(current + 1)}
        >
          Older
        </Button>
      </HStack>
      <Box className="h-112">
        <WheelNav.Root current={current} aria-label="Releases">
          <ReleaseRows releases={RELEASES} onSelect={setCurrent} />
        </WheelNav.Root>
      </Box>
    </VStack>
  );
}

export const Interactive: Story = {
  render: () => <InteractiveWheel />,
};
