import type { Meta, StoryObj } from '@storybook/react-vite';
import { HStack } from '../stack';
import { Text } from '../text';
import { Box } from './box';

const SURFACES = ['page', 'surface', 'raised', 'overlay', 'hover', 'glass'] as const;

const RADII = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', 'full'] as const;

const BORDERS = ['default', 'faint', 'strong'] as const;

const meta = {
  title: 'Primitives/Box',
  component: Box,
  args: {
    children: 'A box takes surface, border, radius, shadow and text tokens',
    surface: 'surface',
    border: 'default',
    borderSide: 'all',
    radius: 'lg',
    className: 'p-4',
  },
  argTypes: {
    surface: { control: 'select', options: SURFACES },
    border: { control: 'select', options: BORDERS },
    radius: { control: 'select', options: RADII },
  },
} satisfies Meta<typeof Box>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Surfaces: Story = {
  render: () => (
    <HStack gap="3" isWrapping>
      {SURFACES.map(surface => (
        <Box
          key={surface}
          surface={surface}
          border="default"
          borderSide="all"
          radius="lg"
          className="w-28 p-3"
        >
          <Text variant="body-sm" font="mono">
            {surface}
          </Text>
        </Box>
      ))}
    </HStack>
  ),
};

export const Radius: Story = {
  render: () => (
    <HStack gap="3" isWrapping>
      {RADII.map(radius => (
        <HStack
          key={radius}
          surface="raised"
          border="strong"
          borderSide="all"
          radius={radius}
          align="center"
          justify="center"
          className="size-16"
        >
          <Text variant="body-sm" font="mono">
            {radius}
          </Text>
        </HStack>
      ))}
    </HStack>
  ),
};

export const Borders: Story = {
  render: () => (
    <HStack gap="3" isWrapping>
      {BORDERS.map(border => (
        <Box key={border} border={border} borderSide="all" radius="md" className="w-28 p-3">
          <Text variant="body-sm" font="mono">
            {border}
          </Text>
        </Box>
      ))}
      <Box border="strong" borderSide="all" isDashed radius="md" className="w-28 p-3">
        <Text variant="body-sm" font="mono">
          isDashed
        </Text>
      </Box>
    </HStack>
  ),
};
