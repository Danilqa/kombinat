import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../button';
import { Card } from '../card';
import * as Carousel from './carousel';

const SLIDES = ['Schedule', 'Webhooks', 'Transcripts', 'Budgets'];

function Controls() {
  const { selectedIndex, scrollPrev, scrollNext } = Carousel.useCarousel();
  return (
    <div className="mt-3 flex items-center justify-end gap-1">
      <Button variant="tertiary" size="icon-small" aria-label="Previous slide" onClick={scrollPrev}>
        <ChevronLeft aria-hidden="true" />
      </Button>
      <span className="min-w-9 text-center text-body-sm text-fg-muted tabular-nums">
        {selectedIndex + 1} / {SLIDES.length}
      </span>
      <Button variant="tertiary" size="icon-small" aria-label="Next slide" onClick={scrollNext}>
        <ChevronRight aria-hidden="true" />
      </Button>
    </div>
  );
}

const meta = {
  title: 'Components/Carousel',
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
              <p className="flex h-full items-center justify-center text-title-sm text-fg">
                {title}
              </p>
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
