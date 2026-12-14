import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Conveyor } from 'design-system';
import { Box, Grid, VStack } from 'design-system/primitives';
import { FEATURES, ORCHESTRATION_SLIDE, SETUP_SLIDE } from './welcome-slides';

const SLIDES = [SETUP_SLIDE, ORCHESTRATION_SLIDE];

interface StackedCardProps {
  label: string;
  children: ReactNode;
}

// A card is active while its middle part is on screen, which plays its backdrop and the flow of its title.
function StackedCard({ label, children }: StackedCardProps) {
  const ref = useRef<HTMLElement>(null);
  const [isActive, setIsActive] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsActive(entry?.isIntersecting ?? false),
      { rootMargin: '-25% 0px -25% 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <Box
      ref={ref}
      as="section"
      aria-label={label}
      data-active={isActive || undefined}
      className="group/slide"
    >
      {children}
    </Box>
  );
}

// The two cards about Kombinat side by side from a laptop up, then the features.
export function WelcomeStack() {
  return (
    <VStack gap="6" className="mx-auto w-full max-w-page px-4 pt-10 sm:px-6 sm:pt-20">
      <Grid gap="4" className="lg:grid-cols-2">
        {SLIDES.map(slide => (
          <StackedCard key={slide.label} label={slide.label}>
            {slide.content}
          </StackedCard>
        ))}
      </Grid>
      <Conveyor label="Features" items={FEATURES} />
    </VStack>
  );
}
