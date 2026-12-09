import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, ButtonGroup } from './button';
import { ChevronDown, MoreHorizontal, Play } from 'lucide-react';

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
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'tertiary'] },
    size: {
      control: 'inline-radio',
      options: ['small', 'medium', 'nav', 'icon-small', 'icon-medium'],
    },
    phoneSize: { control: 'inline-radio', options: ['same', 'small', 'medium', 'large', 'field'] },
    tapArea: { control: 'inline-radio', options: ['none', 'around', 'vertical'] },
    isIconOnPhone: { control: 'boolean' },
    isActive: { control: 'boolean' },
    isGlass: { control: 'boolean' },
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: args => (
    <div className="flex flex-wrap items-center gap-2">
      <Button {...args} variant="primary">
        Primary
      </Button>
      <Button {...args} variant="secondary">
        Secondary
      </Button>
      <Button {...args} variant="tertiary">
        Tertiary
      </Button>
    </div>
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
        <Play aria-hidden="true" />
        Run now
      </>
    ),
  },
};

export const IconOnly: Story = {
  args: {
    variant: 'tertiary',
    size: 'icon-small',
    'aria-label': 'More actions',
    children: <MoreHorizontal aria-hidden="true" />,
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

export const Segments: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <ButtonGroup>
        <Button size="small" segment="first">
          <Play aria-hidden="true" />
          Run now
        </Button>
        <Button size="small" segment="last" aria-label="More ways to run">
          <ChevronDown aria-hidden="true" />
        </Button>
      </ButtonGroup>
      <ButtonGroup>
        <Button variant="secondary" size="small" segment="first">
          <Play aria-hidden="true" />
          Run now
        </Button>
        <Button variant="secondary" size="small" segment="last" aria-label="More ways to run">
          <ChevronDown aria-hidden="true" />
        </Button>
      </ButtonGroup>
    </div>
  ),
};

// The phone sizes show in the viewport of a phone: max-sm is under 640px.
export const PhoneSizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="small" phoneSize="large">
        Large on a phone
      </Button>
      <Button size="small" phoneSize="field">
        Field height on a phone
      </Button>
      <Button variant="tertiary" size="icon-small" phoneSize="large" aria-label="More actions">
        <MoreHorizontal aria-hidden="true" />
      </Button>
      <Button size="small" isIconOnPhone tapArea="around">
        <Play aria-hidden="true" />
        <span className="max-sm:sr-only">Icon only on a phone</span>
      </Button>
    </div>
  ),
};
