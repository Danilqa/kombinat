import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { checkPrefersReducedMotion } from '../environment';
import { cn } from '../utils';
import {
  getMoveDuration,
  placeAt,
  startMove,
  toRestFrame,
  type PillFrame,
  type PillPlace,
  type RubberMove,
} from './rubber-move';

interface PillBox extends PillPlace {
  item: Element | null;
  isVisible: boolean;
}

const HIDDEN_BOX: PillBox = {
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  trackWidth: 0,
  item: null,
  isVisible: false,
};

const SAME_PLACE_DISTANCE = 0.05;

// How far the ends reach under the middle, so no seam shows between them at a fraction of a pixel.
const PART_OVERLAP = 2;

const ACTIVE_ATTRIBUTES = ['data-active', 'data-state', 'aria-current', 'aria-selected'];

function checkIsSameBox(a: PillBox, b: PillBox): boolean {
  return (
    a.item === b.item &&
    a.isVisible === b.isVisible &&
    (['x', 'y', 'width', 'height', 'trackWidth'] as const).every(
      side => Math.abs(a[side] - b[side]) < SAME_PLACE_DISTANCE,
    )
  );
}

// A pressed item is drawn smaller for a moment, so its size comes from its layout, which no
// transform changes, and its place from its centre, which stays.
function measurePlace(item: Element, track: Element): PillPlace {
  const trackRect = track.getBoundingClientRect();
  const itemRect = item.getBoundingClientRect();
  const style = getComputedStyle(item);
  const width = parseFloat(style.width);
  const height = parseFloat(style.height);
  return {
    x: itemRect.left + itemRect.width / 2 - width / 2 - trackRect.left,
    y: itemRect.top + itemRect.height / 2 - height / 2 - trackRect.top,
    width,
    height,
    trackWidth: trackRect.width,
  };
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
  maxRadius: number;
}

const SHAPE_STYLES: Record<SlidingPillShape, SlidingPillShapeStyle> = {
  round: {
    startClassName: 'rounded-l-full',
    endClassName: 'rounded-r-full',
    maxRadius: Infinity,
  },
  square: {
    startClassName: 'rounded-l-lg',
    endClassName: 'rounded-r-lg',
    maxRadius: 8,
  },
};

interface PlayedMove {
  move: RubberMove;
  item: Element | null;
  animation: Animation | undefined;
}

// The ends scale evenly and the middle stretches between them, so the corners stay round and
// transforms alone draw every frame, which Safari needs to keep the pill smooth and under the text.
function getPartTransforms({ left, top, width, scale }: PillFrame, height: number, radius: number) {
  const thickness = radius > 0 ? Math.min(scale, width / (radius * 2)) : scale;
  const y = top + (height * (1 - thickness)) / 2;
  const end = radius * thickness;
  return [
    `translate(${left}px, ${y}px) scale(${thickness}, ${thickness})`,
    `translate(${left + end}px, ${y}px) scale(${width - end * 2}, ${thickness})`,
    `translate(${left + width - end - PART_OVERLAP * thickness}px, ${y}px) scale(${thickness}, ${thickness})`,
  ] as const;
}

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
  const playedRef = useRef<PlayedMove>(null);
  const [box, setBox] = useState(HIDDEN_BOX);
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
        const next = { ...measurePlace(active, container), item: active, isVisible: true };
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
  const radius = Math.min(shapeStyle.maxRadius, box.height / 2);

  const play = useEffectEvent((next: PillBox) => {
    if (!next.isVisible) {
      playedRef.current = null;
      return;
    }
    const played = playedRef.current;
    const canMove = isAfterFirstPaint && !checkPrefersReducedMotion();
    const move =
      played !== null && canMove
        ? startMove({
            previous: played.move,
            elapsedMs: Number(played.animation?.currentTime ?? Infinity),
            to: next,
            isSameItem: played.item === next.item,
          })
        : placeAt(next);
    const keyframes = move.frames.map(frame => getPartTransforms(frame, next.height, radius));
    const animations = [...(pillRef.current?.children ?? [])].map((part, index) => {
      for (const animation of part.getAnimations()) animation.cancel();
      if (keyframes.length === 0) return undefined;
      return part.animate(
        keyframes.map(transforms => ({ transform: transforms[index] })),
        { duration: getMoveDuration(move) },
      );
    });
    playedRef.current = { move, item: next.item, animation: animations[0] };
  });

  useLayoutEffect(() => {
    play(box);
  }, [box]);

  const [startTransform, middleTransform, endTransform] = getPartTransforms(
    toRestFrame(box),
    box.height,
    radius,
  );
  const partClassName = cn(
    'absolute inset-y-0 left-0 origin-top-left will-change-transform',
    TONE_CLASS_NAMES[tone],
  );
  return (
    <span
      ref={pillRef}
      data-slot="sliding-pill"
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute top-0 left-0',
        isAfterFirstPaint && 'transition-opacity duration-lg ease-out-quint',
        !box.isVisible && 'opacity-0',
      )}
      style={{ height: box.height }}
    >
      <span
        className={cn(partClassName, shapeStyle.startClassName)}
        style={{ width: radius + PART_OVERLAP, transform: startTransform }}
      />
      <span className={cn(partClassName, 'w-px')} style={{ transform: middleTransform }} />
      <span
        className={cn(partClassName, shapeStyle.endClassName)}
        style={{ width: radius + PART_OVERLAP, transform: endTransform }}
      />
    </span>
  );
}
