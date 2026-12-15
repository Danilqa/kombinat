import type { CSSProperties } from 'react';
import { cn } from 'design-system';
import { Box } from 'design-system/primitives';
import manifest from './backdrops/manifest.json';

export type WelcomeBackdropKind = 'ribbon' | 'ripples' | 'thermal' | 'swirl' | 'corners';

interface BackdropPiece {
  file: string;
  screens: string;
  anchorX: number;
  anchorY: number;
  x: number;
  y: number;
  width: number;
  height: number;
  cardWidthUnits: number;
}

// pnpm --filter promo welcome-backdrops renders these from packages/promo/src/stills/welcome-backdrops.ts.
const IMAGES = import.meta.glob<string>('./backdrops/*.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});

// The wide pieces follow the width of the card, not of the screen, so a card in a column of two on
// a laptop takes the pieces made for a narrow one and keeps its text clear.
const SCREEN_CLASSES: Record<string, string> = {
  lg: '@max-4xl:hidden',
  'max-lg': '@4xl:hidden',
  'sm-to-lg': 'max-sm:hidden @4xl:hidden',
  'max-sm': 'sm:hidden',
};

function getImage(file: string) {
  const image = IMAGES[`./backdrops/${file}`];
  if (image === undefined) throw new Error(`No backdrop image ${file}`);
  return image;
}

// A frame is in CSS px from its corner of the card, or in fractions of the card's width.
function getPieceStyle(piece: BackdropPiece): CSSProperties {
  const unit = piece.cardWidthUnits === 0 ? '1px' : `${100 / piece.cardWidthUnits}cqw`;
  return {
    left: `calc(${piece.anchorX * 100}% + ${piece.x} * ${unit})`,
    top: `calc(${piece.anchorY * 100}% + ${piece.y} * ${unit})`,
    width: `calc(${piece.width} * ${unit})`,
    height: `calc(${piece.height} * ${unit})`,
  };
}

const GRAIN_STYLE: CSSProperties = {
  backgroundImage: `url(${getImage(manifest.grain.file)})`,
  backgroundSize: `${manifest.grain.size}px`,
};

interface WelcomeBackdropProps {
  kind: WelcomeBackdropKind;
}

export function WelcomeBackdrop({ kind }: WelcomeBackdropProps) {
  const pieces: BackdropPiece[] = manifest.pieces[kind];

  return (
    <Box aria-hidden="true" className="pointer-events-none absolute inset-0">
      <Box className="absolute inset-0 animate-backdrop-drift will-change-transform paused group-data-active/slide:running motion-reduce:animate-none">
        {/* The images are opaque, with the surface colour where no shape reaches, so overlapping ones lighten each other. */}
        {pieces.map(piece => (
          <img
            key={piece.file}
            src={getImage(piece.file)}
            alt=""
            decoding="async"
            draggable={false}
            style={getPieceStyle(piece)}
            className={cn('absolute max-w-none mix-blend-lighten', SCREEN_CLASSES[piece.screens])}
          />
        ))}
      </Box>
      <Box style={GRAIN_STYLE} className="absolute inset-0 opacity-16" />
    </Box>
  );
}
