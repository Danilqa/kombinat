import { Icon } from '../icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, ButtonGroup } from './button';
import { ChevronDown, MoreHorizontal, Play } from 'lucide-react';
import { HStack, Text } from '../primitives';

const meta = {
  title: 'Components/Button',
  component: Button,
  args: {
    children: 'Run now',
    variant: 'primary',
    size: 'medium',
    isActive: false,
    isGlass: false,
    disabled: false,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'tertiary', 'soft'] },
    size: {
      control: 'inline-radio',
      options: ['small', 'medium', 'large', 'nav', 'icon-small', 'icon-medium'],
    },
    phoneSize: { control: 'inline-radio', options: ['same', 'small', 'medium', 'large', 'field'] },
    tapArea: { control: 'inline-radio', options: ['none', 'around', 'vertical'] },
    isIconOnPhone: { control: 'boolean' },
    isActive: { control: 'boolean' },
    isGlass: { control: 'boolean' },
    isPending: { control: 'boolean' },
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: args => (
    <HStack isWrapping align="center" gap="2">
      <Button {...args} variant="primary">
        Primary
      </Button>
      <Button {...args} variant="secondary">
        Secondary
      </Button>
      <Button {...args} variant="soft">
        Soft
      </Button>
      <Button {...args} variant="tertiary">
        Tertiary
      </Button>
    </HStack>
  ),
};

export const Small: Story = {
  ...Variants,
  args: { size: 'small' },
};

export const WithIcon: Story = {
  args: {
    children: (
      <>
        <Icon icon={Play} size="sm" />
        Run now
      </>
    ),
  },
};

export const SoftWithIcon: Story = {
  args: { ...WithIcon.args, variant: 'soft' },
};

export const IconOnly: Story = {
  args: {
    variant: 'tertiary',
    size: 'icon-small',
    'aria-label': 'More actions',
    children: <Icon icon={MoreHorizontal} size="sm" />,
  },
};

export const ActiveTertiary: Story = {
  args: { variant: 'tertiary', isActive: true, children: 'Runs' },
};

export const Glass: Story = {
  args: { variant: 'secondary', isGlass: true, children: 'Star on GitHub' },
};

export const Disabled: Story = {
  ...Variants,
  args: { disabled: true },
};

export const AriaDisabled: Story = {
  ...Variants,
  args: { 'aria-disabled': true },
};

export const Pending: Story = {
  args: { variant: 'secondary', size: 'small', isPending: true },
  render: args => (
    <HStack align="center" gap="2">
      <Button {...args} pendingLabel="Retrying…" aria-disabled={args.isPending || undefined}>
        Retry now
      </Button>
      <Button variant="tertiary" size="small">
        Stop retrying
      </Button>
    </HStack>
  ),
};

export const Segments: Story = {
  render: () => (
    <HStack isWrapping align="center" gap="3">
      <ButtonGroup>
        <Button size="small" segment="first">
          <Icon icon={Play} size="sm" />
          Run now
        </Button>
        <Button size="small" segment="last" aria-label="More ways to run">
          <Icon icon={ChevronDown} size="sm" />
        </Button>
      </ButtonGroup>
      <ButtonGroup>
        <Button variant="secondary" size="small" segment="first">
          <Icon icon={Play} size="sm" />
          Run now
        </Button>
        <Button variant="secondary" size="small" segment="last" aria-label="More ways to run">
          <Icon icon={ChevronDown} size="sm" />
        </Button>
      </ButtonGroup>
    </HStack>
  ),
};

export const PhoneSizes: Story = {
  render: () => (
    <HStack isWrapping align="center" gap="2">
      <Button size="small" phoneSize="large">
        Large on a phone
      </Button>
      <Button size="small" phoneSize="field">
        Field height on a phone
      </Button>
      <Button variant="tertiary" size="icon-small" phoneSize="large" aria-label="More actions">
        <Icon icon={MoreHorizontal} size="sm" />
      </Button>
      <Button size="small" isIconOnPhone tapArea="around">
        <Icon icon={Play} size="sm" />
        <Text className="max-sm:sr-only">Icon only on a phone</Text>
      </Button>
    </HStack>
  ),
};

const BUTTON_VARIANTS = ['primary', 'secondary', 'tertiary', 'soft'] as const;

const TEXT_SIZES = ['small', 'medium', 'large', 'nav'] as const;

const ICON_SIZES = ['icon-small', 'icon-medium'] as const;

export const AllVariants: Story = {
  render: () => (
    <table className="border-separate border-spacing-x-4 border-spacing-y-3 text-left">
      <thead>
        <tr>
          <th className="text-body-sm font-normal text-fg-muted">variant</th>
          {TEXT_SIZES.map(size => (
            <th key={size} className="text-body-sm font-normal text-fg-muted">
              {size}
            </th>
          ))}
          {ICON_SIZES.map(size => (
            <th key={size} className="text-body-sm font-normal text-fg-muted">
              {size}
            </th>
          ))}
          <th className="text-body-sm font-normal text-fg-muted">isActive</th>
          <th className="text-body-sm font-normal text-fg-muted">aria-disabled</th>
        </tr>
      </thead>
      <tbody>
        {BUTTON_VARIANTS.map(variant => (
          <tr key={variant}>
            <th className="font-mono text-body-sm font-normal text-fg">{variant}</th>
            {TEXT_SIZES.map(size => (
              <td key={size}>
                <Button variant={variant} size={size}>
                  <Icon icon={Play} size="sm" />
                  Run now
                </Button>
              </td>
            ))}
            {ICON_SIZES.map(size => (
              <td key={size}>
                <Button variant={variant} size={size} aria-label="More actions">
                  <Icon icon={MoreHorizontal} size="sm" />
                </Button>
              </td>
            ))}
            <td>
              <Button variant={variant} size="small" isActive>
                Runs
              </Button>
            </td>
            <td>
              <Button variant={variant} size="small" aria-disabled>
                Run now
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  ),
};
