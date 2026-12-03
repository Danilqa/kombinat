import useEmblaCarousel, { type UseEmblaCarouselType } from 'embla-carousel-react';
import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures';
import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from 'react';
import { checkPrefersReducedMotion, cn } from '../utils';

type CarouselApi = NonNullable<UseEmblaCarouselType[1]>;

type CarouselOptions = NonNullable<Parameters<typeof useEmblaCarousel>[0]>;

interface CarouselContextValue {
  viewportRef: UseEmblaCarouselType[0];
  selectedIndex: number;
  activeIndex: number;
  scrollTo: (index: number) => void;
  scrollPrev: () => void;
  scrollNext: () => void;
}

const CarouselContext = createContext<CarouselContextValue | null>(null);

function useCarousel(): CarouselContextValue {
  const context = use(CarouselContext);
  if (context === null) throw new Error('useCarousel must be used within a <Carousel.Root>');
  return context;
}

function getSlideInView(api: CarouselApi): number {
  const viewportLeft = api.rootNode().getBoundingClientRect().left;
  const distances = api
    .slideNodes()
    .map(slide => Math.abs(slide.getBoundingClientRect().left - viewportLeft));
  return distances.indexOf(Math.min(...distances));
}

interface CarouselProps extends Omit<ComponentProps<'section'>, 'ref'> {
  options?: CarouselOptions;
}

// The slide that covers most of the viewport is the active one, and changes halfway through a
// drag or a scroll. The selected one is where the carousel settles, known as soon as it starts.
function Carousel({ options, className, children, onKeyDown, ...props }: CarouselProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [viewportRef, api] = useEmblaCarousel(options, [WheelGesturesPlugin()]);
  const [selectedIndex, setSelectedIndex] = useState(options?.startIndex ?? 0);
  const [activeIndex, setActiveIndex] = useState(options?.startIndex ?? 0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (api === undefined) return;
    let isPointerDown = false;
    const handlePointerDown = () => {
      isPointerDown = true;
    };
    const handlePointerUp = () => {
      isPointerDown = false;
      setIsDragging(false);
    };
    const update = () => {
      if (isPointerDown) {
        window.getSelection()?.removeAllRanges();
        setIsDragging(true);
      }
      const slideInView = getSlideInView(api);
      const slides = api.slideNodes();
      const hasFocusInHiddenSlide = slides.some(
        (slide, index) => index !== slideInView && slide.contains(document.activeElement),
      );
      // The hidden slides are inert, so the focus would drop to the body and leave the carousel.
      if (hasFocusInHiddenSlide) sectionRef.current?.focus({ preventScroll: true });
      setActiveIndex(slideInView);
      setSelectedIndex(api.selectedScrollSnap());
    };
    update();
    api.on('pointerDown', handlePointerDown).on('pointerUp', handlePointerUp);
    api.on('scroll', update).on('select', update).on('settle', update).on('reInit', update);
    return () => {
      api.off('pointerDown', handlePointerDown).off('pointerUp', handlePointerUp);
      api.off('scroll', update).off('select', update).off('settle', update).off('reInit', update);
    };
  }, [api]);

  function scrollTo(index: number) {
    if (api === undefined) return;
    const count = api.scrollSnapList().length;
    api.scrollTo((index + count) % count, checkPrefersReducedMotion());
  }

  function scrollPrev() {
    if (api !== undefined) scrollTo(api.selectedScrollSnap() - 1);
  }

  function scrollNext() {
    if (api !== undefined) scrollTo(api.selectedScrollSnap() + 1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollNext();
    }
  }

  return (
    <CarouselContext
      value={{
        viewportRef,
        selectedIndex,
        activeIndex,
        scrollTo,
        scrollPrev,
        scrollNext,
      }}
    >
      <section
        ref={sectionRef}
        tabIndex={-1}
        aria-roledescription="carousel"
        data-slot="carousel"
        data-dragging={isDragging || undefined}
        onKeyDown={handleKeyDown}
        className={cn('outline-none data-dragging:select-none', className)}
        {...props}
      >
        {children}
      </section>
    </CarouselContext>
  );
}

interface CarouselContentProps extends ComponentProps<'div'> {}

function CarouselContent({ className, ...props }: CarouselContentProps) {
  const { viewportRef } = useCarousel();
  return (
    <div ref={viewportRef} data-slot="carousel-content" className="overflow-hidden">
      <div className={cn('flex touch-pan-y touch-pinch-zoom', className)} {...props} />
    </div>
  );
}

interface CarouselItemProps extends ComponentProps<'div'> {
  index: number;
}

function CarouselItem({ index, className, ...props }: CarouselItemProps) {
  const { activeIndex } = useCarousel();
  const isActive = index === activeIndex;
  return (
    <div
      role="group"
      aria-roledescription="slide"
      data-slot="carousel-item"
      inert={!isActive}
      data-active={isActive || undefined}
      className={cn('min-w-0 shrink-0 grow-0 basis-full', className)}
      {...props}
    />
  );
}

export {
  Carousel as Root,
  CarouselContent as Content,
  CarouselItem as Item,
  useCarousel,
  type CarouselOptions,
};
