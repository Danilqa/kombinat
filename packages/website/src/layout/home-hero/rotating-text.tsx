import { useEffect, useState, type CSSProperties } from 'react';
import { checkPrefersReducedMotion, cn } from 'design-system';
import { Box } from 'design-system/primitives';
import type { TextMotion } from './text-motions';
import { useGradientLayout } from './use-gradient-layout';

type ItemState = 'shown' | 'left' | 'next';

const ITEM_CLASSES: Record<ItemState, string> = {
  shown: '',
  left: 'motion-safe:animate-text-out motion-reduce:opacity-0',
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

// Each piece is shifted by its place in the line, so the pieces read as one flowing gradient.
const GRADIENT_STYLE: CSSProperties = {
  backgroundSize: 'calc(var(--line-w, 0px) * 2) 100%',
  backgroundPositionX: 'calc(var(--flow-x) - var(--piece-x, 0px))',
};

function getItemState(index: number, turn: number, count: number): ItemState {
  if (index === turn % count) return 'shown';
  if (turn > 0 && index === (turn - 1) % count) return 'left';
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

function SplitText({ text, state, isGradient }: SplitTextProps) {
  const words = text.split(' ');
  return words.map((word, index) => (
    <Box as="span" key={`${word}-${index}`}>
      <Piece text={word} index={index} state={state} isGradient={isGradient} />
      {index < words.length - 1 && ' '}
    </Box>
  ));
}

interface RotatingTextProps {
  items: string[];
  motion: TextMotion;
  isGradient?: boolean;
  className?: string;
}

export function RotatingText({ items, motion, isGradient = false, className }: RotatingTextProps) {
  const ref = useGradientLayout(isGradient);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (checkPrefersReducedMotion()) return;
    const timer = setInterval(() => {
      setTurn(previous => previous + 1);
    }, motion.holdMs);
    return () => {
      clearInterval(timer);
    };
  }, [motion.holdMs]);
  return (
    <Box ref={ref} as="span" aria-hidden="true" className="grid" style={motion.style}>
      {items.map((item, index) => {
        const state = getItemState(index, turn, items.length);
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
