import Splide from '@splidejs/splide';
import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from 'react';
import { cn } from '../utils';

interface CarouselOptions {
  startIndex?: number;
  rewind?: boolean;
}

interface DragSample {
  position: number;
  time: number;
}

interface PendingFlick {
  startIndex: number;
  direction: number;
}

interface CarouselContextValue {
  selectedIndex: number;
  activeIndex: number;
  scrollTo: (index: number) => void;
  scrollPrev: () => void;
  scrollNext: () => void;
}

const SPEED_MS = 400;
const REWIND_SPEED_MS = 600;
const EASING = 'var(--ease-out-quint)';
const WHEEL_THRESHOLD_PX = 30;
const WHEEL_GESTURE_GAP_MS = 250;
const WHEEL_NEW_GESTURE_MIN_PX = 15;
const FLICK_SAMPLE_MS = 100;
const FLICK_MIN_SPEED_PX_PER_MS = 0.2;
const FLICK_MIN_SHARE = 0.25;

const CarouselContext = createContext<CarouselContextValue | null>(null);

function useCarousel(): CarouselContextValue {
  const context = use(CarouselContext);
  if (context === null) throw new Error('useCarousel must be used within a <Carousel.Root>');
  return context;
}

function getSlideInView(splide: Splide): number {
  const { track, slides } = splide.Components.Elements;
  const trackLeft = track.getBoundingClientRect().left;
  const distances = slides.map(slide => Math.abs(slide.getBoundingClientRect().left - trackLeft));
  return distances.indexOf(Math.min(...distances));
}

function checkIsNewWheelGesture(delta: number, previousDelta: number): boolean {
  return (
    Math.abs(delta) > WHEEL_NEW_GESTURE_MIN_PX && Math.abs(delta) > Math.abs(previousDelta) * 2
  );
}

// Splide reads the speed from samples it saves every 200 ms, so a flick that ends on a save reads as
// standing still and snaps back.
function getFlickDirection(samples: DragSample[], width: number, now: number): number {
  const first = samples[0];
  const last = samples.at(-1);
  if (first === undefined || last === undefined) return 0;
  const recent = samples.find(sample => last.time - sample.time <= FLICK_SAMPLE_MS) ?? last;
  const elapsed = last.time - recent.time;
  const isStill = now - last.time > FLICK_SAMPLE_MS || elapsed === 0;
  const speed = isStill ? 0 : (last.position - recent.position) / elapsed;
  if (Math.abs(speed) >= FLICK_MIN_SPEED_PX_PER_MS) return -Math.sign(speed);
  const distance = last.position - first.position;
  return Math.abs(distance) >= width * FLICK_MIN_SHARE ? -Math.sign(distance) : 0;
}

interface CarouselProps extends Omit<ComponentProps<'section'>, 'ref'> {
  options?: CarouselOptions;
}

// The slide that covers most of the viewport is the active one, and changes halfway through a
// drag or a slide. The selected one is where the carousel settles, known as soon as it starts.
function Carousel({
  options,
  className,
  children,
  onKeyDown,
  'aria-label': label,
  ...props
}: CarouselProps) {
  const rootRef = useRef<HTMLElement>(null);
  const splideRef = useRef<Splide | null>(null);
  const startIndex = options?.startIndex ?? 0;
  const shouldRewind = options?.rewind ?? true;
  const [selectedIndex, setSelectedIndex] = useState(startIndex);
  const [activeIndex, setActiveIndex] = useState(startIndex);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (root === null) return;
    const splide = new Splide(root, {
      start: startIndex,
      rewind: shouldRewind,
      rewindByDrag: shouldRewind,
      speed: SPEED_MS,
      rewindSpeed: REWIND_SPEED_MS,
      easing: EASING,
      dragMinThreshold: { mouse: 4, touch: 10 },
      arrows: false,
      pagination: false,
      keyboard: false,
      live: false,
      focusableNodes: '',
      label: label ?? '',
      labelledby: '',
    });
    let isPointerDragging = false;
    let isMoving = false;
    let frame = 0;
    let wheelDelta = 0;
    let previousWheelDelta = 0;
    let isWheelLocked = false;
    let wheelTimer = 0;
    let dragSamples: DragSample[] = [];
    let dragStartIndex = startIndex;
    let pendingFlick: PendingFlick | null = null;

    const recordDragSample = () => {
      dragSamples.push({ position: splide.Components.Move.getPosition(), time: performance.now() });
    };

    const update = () => {
      const slideInView = getSlideInView(splide);
      const hasFocusInHiddenSlide = splide.Components.Elements.slides.some(
        (slide, index) => index !== slideInView && slide.contains(document.activeElement),
      );
      // The hidden slides are inert, so the focus would drop to the body and leave the carousel.
      if (hasFocusInHiddenSlide) root.focus({ preventScroll: true });
      setActiveIndex(slideInView);
    };

    const follow = () => {
      update();
      frame = isPointerDragging || isMoving ? requestAnimationFrame(follow) : 0;
    };

    const startFollowing = () => {
      if (frame === 0) frame = requestAnimationFrame(follow);
    };

    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        isWheelLocked = false;
        wheelDelta = 0;
      }, WHEEL_GESTURE_GAP_MS);
      if (isWheelLocked && checkIsNewWheelGesture(event.deltaX, previousWheelDelta)) {
        isWheelLocked = false;
        wheelDelta = 0;
      }
      previousWheelDelta = event.deltaX;
      if (isWheelLocked) return;
      wheelDelta += event.deltaX;
      if (Math.abs(wheelDelta) < WHEEL_THRESHOLD_PX) return;
      isWheelLocked = true;
      splide.go(wheelDelta > 0 ? '>' : '<');
    };

    splide.on('drag', () => {
      dragSamples = [];
      dragStartIndex = splide.index;
      recordDragSample();
    });
    splide.on('dragging', () => {
      recordDragSample();
      if (isPointerDragging) return;
      isPointerDragging = true;
      window.getSelection()?.removeAllRanges();
      setIsDragging(true);
      startFollowing();
    });
    splide.on('dragged', () => {
      if (isPointerDragging) {
        const width = splide.Components.Elements.track.clientWidth;
        const direction = getFlickDirection(dragSamples, width, performance.now());
        pendingFlick = { startIndex: dragStartIndex, direction };
        queueMicrotask(() => {
          pendingFlick = null;
        });
      }
      isPointerDragging = false;
      setIsDragging(false);
    });
    splide.on('move', index => {
      const flick = pendingFlick;
      pendingFlick = null;
      if (flick !== null && flick.direction !== 0 && index === flick.startIndex) {
        queueMicrotask(() => splide.go(flick.direction > 0 ? '>' : '<'));
      }
      isMoving = true;
      setSelectedIndex(index);
      startFollowing();
    });
    splide.on('moved', () => {
      isMoving = false;
      update();
    });
    root.addEventListener('wheel', handleWheel, { passive: false });
    splide.mount();
    splideRef.current = splide;
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(wheelTimer);
      root.removeEventListener('wheel', handleWheel);
      splideRef.current = null;
      splide.destroy(false);
    };
  }, [startIndex, shouldRewind, label]);

  function scrollTo(index: number) {
    const splide = splideRef.current;
    if (splide === null) return;
    splide.go((index + splide.length) % splide.length);
  }

  function scrollPrev() {
    splideRef.current?.go('<');
  }

  function scrollNext() {
    splideRef.current?.go('>');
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
        selectedIndex,
        activeIndex,
        scrollTo,
        scrollPrev,
        scrollNext,
      }}
    >
      <section
        ref={rootRef}
        tabIndex={-1}
        aria-label={label}
        aria-roledescription="carousel"
        data-slot="carousel"
        data-dragging={isDragging || undefined}
        onKeyDown={handleKeyDown}
        className={cn('splide outline-none data-dragging:select-none', className)}
        {...props}
      >
        {children}
      </section>
    </CarouselContext>
  );
}

interface CarouselContentProps extends ComponentProps<'div'> {}

function CarouselContent({ className, ...props }: CarouselContentProps) {
  return (
    <div data-slot="carousel-content" className="splide__track overflow-hidden">
      <div className={cn('splide__list flex touch-pan-y touch-pinch-zoom', className)} {...props} />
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
      className={cn('splide__slide min-w-0 shrink-0 grow-0 basis-full', className)}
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
