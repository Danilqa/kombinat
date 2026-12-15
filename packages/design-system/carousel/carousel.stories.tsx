import { Icon } from '../icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../button';
import { Card } from '../card';
import * as Carousel from './carousel';
import { HStack, Text } from '../primitives';

const SLIDES = ['Schedule', 'Webhooks', 'Transcripts', 'Budgets'];

function Controls() {
  const { selectedIndex, scrollPrev, scrollNext } = Carousel.useCarousel();
  return (
    <HStack align="center" justify="end" gap="1" className="mt-3">
      <Button variant="tertiary" size="icon-small" aria-label="Previous slide" onClick={scrollPrev}>
        <Icon icon={ChevronLeft} size="sm" />
      </Button>
      <Text variant="body-sm" tone="muted" isNumeric className="min-w-9 text-center">
        {selectedIndex + 1} / {SLIDES.length}
      </Text>
      <Button variant="tertiary" size="icon-small" aria-label="Next slide" onClick={scrollNext}>
        <Icon icon={ChevronRight} size="sm" />
      </Button>
    </HStack>
  );
}

const meta = {
  title: 'Website/Carousel',
  component: Carousel.Root,
  subcomponents: {
    'Carousel.Content': Carousel.Content,
    'Carousel.Item': Carousel.Item,
  },
  args: { 'aria-label': 'Features' },
} satisfies Meta<typeof Carousel.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: args => (
    <Carousel.Root {...args} className="max-w-md">
      <Carousel.Content>
        {SLIDES.map((title, index) => (
          <Carousel.Item
            key={title}
            index={index}
            aria-label={`${index + 1} of ${SLIDES.length}: ${title}`}
            className="px-2"
          >
            <Card.Root className="h-40">
              <HStack
                as="p"
                variant="title-sm"
                tone="fg"
                align="center"
                justify="center"
                className="h-full"
              >
                {title}
              </HStack>
            </Card.Root>
          </Carousel.Item>
        ))}
      </Carousel.Content>
      <Controls />
    </Carousel.Root>
  ),
};

export const WithoutRewind: Story = {
  ...Default,
  args: { options: { rewind: false } },
};
