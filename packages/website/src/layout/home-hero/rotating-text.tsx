import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { checkPrefersReducedMotion, cn } from 'design-system';
import { Box } from 'design-system/primitives';
import type { TextMotion } from './text-motions';

type ItemState = 'shown' | 'left' | 'next';

const ITEM_CLASSES: Record<ItemState, string> = {
  shown: '',
  left: 'motion-safe:animate-text-out',
  next: 'opacity-0',
};

const PIECE_CLASSES: Record<ItemState, string> = {
  shown: 'motion-safe:animate-text-in',
  left: '',
  next: '',
};

interface IndexStyle extends CSSProperties {
  '--text-index': number;
}

// Each piece carries its own copy of the gradient, sized to the whole line and shifted by where the
// piece sits in it, so the pieces read as one flowing gradient while each moves on its own.
const GRADIENT_STYLE: CSSProperties = {
  backgroundSize: 'calc(var(--line-w, 0px) * 2) 100%',
  backgroundPositionX: 'calc(var(--flow-x) - var(--piece-x, 0px))',
};

function getItemState(index: number, shown: number, count: number): ItemState {
  if (index === shown) return 'shown';
  if (index === (shown - 1 + count) % count) return 'left';
  return 'next';
}

interface PieceProps {
  text: string;
  index: number;
  state: ItemState;
  isGradient: boolean;
}

function Piece({ text, index, state, isGradient }: PieceProps) {
  const style: IndexStyle = { '--text-index': index, ...(isGradient ? GRADIENT_STYLE : {}) };
  return (
    <Box
      as="span"
      data-piece
      className={cn(
        'inline-block',
        isGradient && 'bg-brand-flow bg-clip-text pb-1 text-transparent',
        PIECE_CLASSES[state],
      )}
      style={style}
    >
      {text}
    </Box>
  );
}

interface SplitTextProps {
  text: string;
  state: ItemState;
  isGradient: boolean;
}

// The words of the line, each animated on its own with a stagger.
function SplitText({ text, state, isGradient }: SplitTextProps) {
  const words = text.split(' ');
  return words.map((word, index) => (
    <Box as="span" key={`${word}-${index}`}>
      <Piece text={word} index={index} state={state} isGradient={isGradient} />
      {index < words.length - 1 && ' '}
    </Box>
  ));
}

// Writes the width of each line and the place of each piece in it, for the gradient of the pieces.
function useGradientLayout(isGradient: boolean) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!isGradient || !grid) return;
    const measure = () => {
      for (const line of grid.children) {
        if (!(line instanceof HTMLElement)) continue;
        line.style.setProperty('--line-w', `${line.offsetWidth}px`);
        for (const piece of line.querySelectorAll<HTMLElement>('[data-piece]')) {
          piece.style.setProperty('--piece-x', `${piece.offsetLeft}px`);
        }
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, [isGradient]);
  return ref;
}

interface RotatingTextProps {
  items: string[];
  motion: TextMotion;
  isGradient?: boolean;
  className?: string;
}

// Lines that take turns in one place. The place is as big as the longest line, so nothing around
// it moves. A reader who asked for less motion sees the first.
export function RotatingText({ items, motion, isGradient = false, className }: RotatingTextProps) {
  const ref = useGradientLayout(isGradient);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (checkPrefersReducedMotion()) return;
    const timer = setInterval(() => setShown(index => (index + 1) % items.length), motion.holdMs);
    return () => clearInterval(timer);
  }, [items.length, motion.holdMs]);
  return (
    <Box ref={ref} as="span" aria-hidden="true" className="grid" style={motion.style}>
      {items.map((item, index) => {
        const state = getItemState(index, shown, items.length);
        return (
          <Box
            as="span"
            key={item}
            className={cn(
              'relative col-start-1 row-start-1 self-center',
              isGradient && 'motion-safe:animate-line-flow',
              ITEM_CLASSES[state],
              className,
            )}
          >
            <SplitText text={item} state={state} isGradient={isGradient} />
          </Box>
        );
      })}
    </Box>
  );
}
