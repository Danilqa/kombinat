import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../utils';

interface PillBox {
  x: number;
  y: number;
  width: number;
  height: number;
  isVisible: boolean;
}

const ACTIVE_ATTRIBUTES = ['data-active', 'data-state', 'aria-current', 'aria-selected'];

function checkIsSameBox(a: PillBox, b: PillBox): boolean {
  return (
    a.x === b.x &&
    a.y === b.y &&
    a.width === b.width &&
    a.height === b.height &&
    a.isVisible === b.isVisible
  );
}

function useIsAfterFirstPaint(): boolean {
  const [isAfterFirstPaint, setIsAfterFirstPaint] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsAfterFirstPaint(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return isAfterFirstPaint;
}

type SlidingPillTone = 'overlay' | 'selected';

const TONE_CLASS_NAMES: Record<SlidingPillTone, string> = {
  overlay: 'bg-overlay',
  selected: 'bg-selected',
};

type SlidingPillShape = 'round' | 'square';

interface SlidingPillShapeStyle {
  startClassName: string;
  endClassName: string;
  getRadius: (height: number) => number;
}

const SHAPE_STYLES: Record<SlidingPillShape, SlidingPillShapeStyle> = {
  round: {
    startClassName: 'rounded-l-full',
    endClassName: 'rounded-r-full',
    getRadius: height => height / 2,
  },
  square: {
    startClassName: 'rounded-l-lg',
    endClassName: 'rounded-r-lg',
    getRadius: height => Math.min(8, height / 2),
  },
};

interface SlidingPillProps {
  activeSelector: string;
  tone?: SlidingPillTone;
  shape?: SlidingPillShape;
}

export function SlidingPill({
  activeSelector,
  tone = 'overlay',
  shape = 'round',
}: SlidingPillProps) {
  const pillRef = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<PillBox>({ x: 0, y: 0, width: 0, height: 0, isVisible: false });
  const isAfterFirstPaint = useIsAfterFirstPaint();

  useLayoutEffect(() => {
    const container = pillRef.current?.parentElement;
    if (!container) return;
    let observedActive: Element | null = null;
    const resizeObserver = new ResizeObserver(() => update());
    // The active item can resize alone, as when its badge appears, while the list keeps its width.
    const observeActive = (active: Element | null) => {
      if (active === observedActive) return;
      if (observedActive) resizeObserver.unobserve(observedActive);
      if (active) resizeObserver.observe(active);
      observedActive = active;
    };
    const update = () => {
      const active = container.querySelector(activeSelector);
      observeActive(active);
      setBox(previous => {
        if (active === null || active.getClientRects().length === 0)
          return previous.isVisible ? { ...previous, isVisible: false } : previous;
        const containerRect = container.getBoundingClientRect();
        const activeRect = active.getBoundingClientRect();
        const next = {
          x: activeRect.left - containerRect.left,
          y: activeRect.top - containerRect.top,
          width: activeRect.width,
          height: activeRect.height,
          isVisible: true,
        };
        return checkIsSameBox(previous, next) ? previous : next;
      });
    };
    update();
    resizeObserver.observe(container);
    for (const item of container.children) {
      if (item !== pillRef.current) resizeObserver.observe(item);
    }
    const mutationObserver = new MutationObserver(update);
    mutationObserver.observe(container, {
      subtree: true,
      attributes: true,
      attributeFilter: ACTIVE_ATTRIBUTES,
    });
    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [activeSelector]);

  const shapeStyle = SHAPE_STYLES[shape];
  const radius = shapeStyle.getRadius(box.height);
  const toneClassName = TONE_CLASS_NAMES[tone];
  const movingPartClassName = cn(
    'absolute inset-y-0 left-0 will-change-transform',
    toneClassName,
    isAfterFirstPaint && 'transition-transform duration-lg ease-out-quint',
  );
  return (
    <span
      ref={pillRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute top-0 left-0 will-change-transform',
        isAfterFirstPaint && 'transition-[transform,opacity] duration-lg ease-out-quint',
        !box.isVisible && 'opacity-0',
      )}
      style={{
        width: box.width,
        height: box.height,
        transform: `translate(${box.x}px, ${box.y}px)`,
      }}
    >
      <span
        className={cn('absolute inset-y-0 left-0', shapeStyle.startClassName, toneClassName)}
        style={{ width: radius + 1 }}
      />
      <span
        className={cn(movingPartClassName, 'w-px origin-left')}
        style={{
          transform: `translateX(${radius}px) scaleX(${Math.max(box.width - radius * 2, 0)})`,
        }}
      />
      <span
        className={cn(movingPartClassName, shapeStyle.endClassName)}
        style={{ width: radius + 1, transform: `translateX(${box.width - radius - 1}px)` }}
      />
    </span>
  );
}
