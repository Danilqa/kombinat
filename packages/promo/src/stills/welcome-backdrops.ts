// The colour fields and the film grain behind the welcome cards of the website.
// pnpm --filter promo welcome-backdrops renders them into the website's welcome-banner/backdrops/.

type BackdropKind = 'ribbon' | 'ripples' | 'thermal' | 'swirl' | 'corners';

type Screens = 'lg' | 'max-lg' | 'sm' | 'sm-to-lg' | 'max-sm';

type Anchor = 'top-right' | 'bottom-left' | 'bottom-right';

interface CardScale {
  // The shapes are drawn in units of the card's width divided by this.
  units: number;
  // The card width the blur is right for, since it stays in CSS px.
  blurredAt: number;
}

interface BackdropPiece {
  screens: Screens;
  anchor: Anchor;
  shapes: string;
  cardScale?: CardScale;
}

interface Backdrop {
  blur: number;
  ramp: string[];
  pieces: BackdropPiece[];
}

export interface RenderedImage {
  file: string;
  base64: string;
}

export interface RenderedPiece {
  file: string;
  screens: Screens;
  anchorX: number;
  anchorY: number;
  x: number;
  y: number;
  width: number;
  height: number;
  // 0 when the frame is in CSS px, else the card's width in the frame's units.
  cardWidthUnits: number;
}

export interface RenderedGrain {
  file: string;
  size: number;
}

export interface WelcomeBackdropsManifest {
  grain: RenderedGrain;
  pieces: Record<string, RenderedPiece[]>;
}

export interface RenderedWelcomeBackdrops {
  images: RenderedImage[];
  manifest: WelcomeBackdropsManifest;
}

export interface WelcomeBackdropsApi {
  render: () => Promise<RenderedWelcomeBackdrops>;
}

declare global {
  interface Window {
    welcomeBackdrops?: WelcomeBackdropsApi;
  }
}

// The --surface token: where no shape reaches, the ramp gives the card's own colour.
const SURFACE = '#111113';

const STROKE = 'fill="none" stroke="#fff" stroke-linecap="round"';

// From sm up, the rings fill the right half of the card and grow with it.
const RIPPLE_RINGS = `
  <g transform="translate(-270 -44) scale(1.9 1)">
    <circle r="34" fill="#fff" />
    <circle ${STROKE} r="84" stroke-width="26" opacity="0.9" />
    <circle ${STROKE} r="136" stroke-width="20" opacity="0.6" />
    <circle ${STROKE} r="184" stroke-width="16" opacity="0.3" />
  </g>`;

const BACKDROPS: Record<BackdropKind, Backdrop> = {
  ribbon: {
    blur: 26,
    ramp: [
      SURFACE,
      SURFACE,
      '#3a1524',
      '#c9503c',
      '#f5b08a',
      '#e379ad',
      '#7a5cf0',
      '#b9a8ff',
      '#efeaff',
    ],
    pieces: [
      {
        screens: 'lg',
        anchor: 'top-right',
        shapes: `
          <path ${STROKE} stroke-width="150" opacity="0.3" d="M-600 -90C-420 50 -260 330 80 200" />
          <path ${STROKE} stroke-width="76" d="M-600 -90C-420 50 -260 330 80 200" />`,
      },
      {
        screens: 'lg',
        anchor: 'bottom-left',
        shapes: `<path ${STROKE} stroke-width="64" opacity="0.8" d="M-70 -60C10 10 120 50 320 70" />`,
      },
      {
        screens: 'max-lg',
        anchor: 'bottom-right',
        shapes: `<path ${STROKE} stroke-width="60" opacity="0.9" d="M-440 60C-300 -50 -150 -140 60 -80" />`,
      },
      {
        screens: 'max-lg',
        anchor: 'top-right',
        shapes: `<circle cx="30" cy="-30" r="80" fill="#fff" opacity="0.45" />`,
      },
    ],
  },
  ripples: {
    blur: 16,
    ramp: [SURFACE, SURFACE, '#221a55', '#5a3fd6', '#6f9bff', '#58cf95', '#c9f7dc', '#eefff5'],
    pieces: [
      {
        screens: 'lg',
        anchor: 'top-right',
        cardScale: { units: 1130, blurredAt: 1054 },
        shapes: RIPPLE_RINGS,
      },
      {
        screens: 'sm-to-lg',
        anchor: 'top-right',
        cardScale: { units: 1130, blurredAt: 760 },
        shapes: RIPPLE_RINGS,
      },
      {
        screens: 'max-sm',
        anchor: 'bottom-right',
        shapes: `
          <circle cx="30" cy="-150" r="50" fill="#fff" />
          <circle ${STROKE} cx="30" cy="-150" r="100" stroke-width="28" opacity="0.7" />
          <circle ${STROKE} cx="30" cy="-150" r="150" stroke-width="22" opacity="0.4" />`,
      },
    ],
  },
  thermal: {
    blur: 24,
    ramp: [SURFACE, SURFACE, '#431a17', '#e0623a', '#35bd62', '#2f7df0', '#a9e4ff', '#e6f8ff'],
    pieces: [
      {
        screens: 'lg',
        anchor: 'bottom-right',
        shapes: `
          <ellipse cx="-130" cy="40" rx="210" ry="90" fill="#fff" opacity="0.5" />
          <ellipse cx="-90" cy="50" rx="150" ry="56" fill="#fff" />
          <circle cx="-370" cy="50" r="80" fill="#fff" opacity="0.7" />`,
      },
      {
        screens: 'lg',
        anchor: 'top-right',
        shapes: `
          <ellipse cx="40" cy="40" rx="70" ry="130" fill="#fff" opacity="0.9" />
          <circle cx="-250" cy="-20" r="44" fill="#fff" opacity="0.75" />`,
      },
      {
        screens: 'lg',
        anchor: 'bottom-left',
        shapes: `<ellipse cx="40" cy="50" rx="170" ry="70" fill="#fff" opacity="0.6" />`,
      },
      {
        screens: 'max-lg',
        anchor: 'bottom-left',
        shapes: `<ellipse cx="40" cy="50" rx="170" ry="70" fill="#fff" opacity="0.9" />`,
      },
      {
        screens: 'max-lg',
        anchor: 'bottom-right',
        shapes: `<ellipse cx="-50" cy="50" rx="150" ry="80" fill="#fff" opacity="0.9" />`,
      },
      {
        screens: 'max-lg',
        anchor: 'top-right',
        shapes: `<circle cx="30" cy="-30" r="70" fill="#fff" opacity="0.4" />`,
      },
    ],
  },
  swirl: {
    blur: 20,
    ramp: [SURFACE, SURFACE, '#0f3438', '#1c8f86', '#6fdba6', '#f5b08a', '#e889b5', '#fde6f0'],
    pieces: [
      {
        screens: 'lg',
        anchor: 'top-right',
        shapes: `
          <path ${STROKE} stroke-width="58" transform="translate(-110 40) rotate(-18) scale(1 0.8)"
            d="M-40 0A40 40 0 0 1 40 0A110 110 0 0 1 -180 0A180 180 0 0 1 180 0A250 250 0 0 1 -320 0" />`,
      },
      {
        screens: 'max-lg',
        anchor: 'bottom-right',
        shapes: `
          <path ${STROKE} stroke-width="46" transform="translate(-60 14) rotate(-18) scale(1.1 0.7)"
            d="M-30 0A30 30 0 0 1 30 0A90 90 0 0 1 -150 0A150 150 0 0 1 150 0" />`,
      },
    ],
  },
  corners: {
    blur: 30,
    ramp: [SURFACE, SURFACE, '#1d1838', '#33287a', '#5a45c4', '#8f7bff', '#e3a7c9', '#f5d9c8'],
    pieces: [
      {
        screens: 'lg',
        anchor: 'bottom-left',
        shapes: `
          <circle cx="-60" cy="120" r="260" fill="#fff" opacity="0.3" />
          <circle cx="-60" cy="120" r="180" fill="#fff" opacity="0.3" />
          <circle cx="-60" cy="120" r="100" fill="#fff" opacity="0.4" />`,
      },
      {
        screens: 'lg',
        anchor: 'top-right',
        shapes: `
          <circle cx="60" cy="-90" r="300" fill="#fff" opacity="0.3" />
          <circle cx="60" cy="-90" r="210" fill="#fff" opacity="0.3" />
          <circle cx="60" cy="-90" r="120" fill="#fff" opacity="0.4" />`,
      },
      {
        screens: 'max-lg',
        anchor: 'bottom-left',
        shapes: `
          <circle cx="-40" cy="60" r="220" fill="#fff" opacity="0.3" />
          <circle cx="-40" cy="60" r="150" fill="#fff" opacity="0.3" />
          <circle cx="-40" cy="60" r="80" fill="#fff" opacity="0.4" />`,
      },
      {
        screens: 'max-lg',
        anchor: 'top-right',
        shapes: `
          <circle cx="50" cy="-60" r="170" fill="#fff" opacity="0.3" />
          <circle cx="50" cy="-60" r="110" fill="#fff" opacity="0.3" />`,
      },
    ],
  },
};

// Image pixels per CSS px. The field is a blur of at least 16 px, so half resolution loses nothing.
const FIELD_SCALE = 0.5;
const FIELD_QUALITY = 0.9;
// How far a piece reaches past the edges at its anchor. The drift moves it at most about 45 px.
const OUTER_REACH = 120;
// How far a piece reaches across the card, wider and taller than any card.
const INNER_REACH = 1400;

// The grain tile in CSS px, drawn at 2x. Fractal noise has no shapes to repeat, so 128 px is enough.
const GRAIN_SIZE = 128;
const GRAIN_DENSITY = 2;
// The levels the grey of the grain keeps. At 16% alpha a step is about 1/100 of white.
const GRAIN_LEVELS = 16;

interface Region {
  x: number;
  y: number;
  width: number;
  height: number;
}

function parseColour(colour: string) {
  return [0, 1, 2].map(channel => parseInt(colour.slice(1 + channel * 2, 3 + channel * 2), 16));
}

interface Point {
  x: number;
  y: number;
}

const ANCHOR_POINTS: Record<Anchor, Point> = {
  'top-right': { x: 1, y: 0 },
  'bottom-left': { x: 0, y: 1 },
  'bottom-right': { x: 1, y: 1 },
};

function getReachRegion(anchor: Anchor): Region {
  const point = ANCHOR_POINTS[anchor];
  return {
    x: point.x === 1 ? -INNER_REACH : -OUTER_REACH,
    y: point.y === 1 ? -INNER_REACH : -OUTER_REACH,
    width: INNER_REACH + OUTER_REACH,
    height: INNER_REACH + OUTER_REACH,
  };
}

async function drawSvg(svg: string, width: number, height: number) {
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (context === null) throw new Error('No 2D canvas');
  context.drawImage(image, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
}

// The blurred coverage of the white shapes, as the alpha of each pixel.
function drawCoverage(shapes: string, blur: number, region: Region, scale: number) {
  const width = Math.round(region.width * scale);
  const height = Math.round(region.height * scale);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"
    viewBox="${region.x} ${region.y} ${region.width} ${region.height}">
    <filter id="blur" filterUnits="userSpaceOnUse" x="-5000" y="-5000" width="10000" height="10000"
      color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="${blur}" />
    </filter>
    <g filter="url(#blur)">${shapes}</g>
  </svg>`;
  return drawSvg(svg, width, height);
}

// Colours the coverage as the table of feComponentTransfer does, and fills the rest with the surface.
function colourCoverage(coverage: ImageData, ramp: string[]) {
  const colours = ramp.map(parseColour);
  const segments = colours.length - 1;
  const field = new ImageData(coverage.width, coverage.height);
  for (let index = 0; index < coverage.data.length; index += 4) {
    const level = ((coverage.data[index + 3] ?? 0) / 255) * segments;
    const segment = Math.min(segments - 1, Math.floor(level));
    const from = colours[segment] ?? [];
    const to = colours[segment + 1] ?? [];
    for (let channel = 0; channel < 3; channel++) {
      const start = from[channel] ?? 0;
      field.data[index + channel] = start + (level - segment) * ((to[channel] ?? 0) - start);
    }
    field.data[index + 3] = 255;
  }
  return field;
}

// The smallest region, in whole image pixels, outside which the ramp gives only the surface.
function findColouredRegion(coverage: ImageData, region: Region, scale: number, ramp: string[]) {
  const threshold = 255 / (ramp.length - 1);
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (let y = 0; y < coverage.height; y++) {
    for (let x = 0; x < coverage.width; x++) {
      if ((coverage.data[(y * coverage.width + x) * 4 + 3] ?? 0) <= threshold) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + 1);
      bottom = Math.max(bottom, y + 1);
    }
  }
  if (left === Infinity) throw new Error('A backdrop piece draws nothing');
  const margin = 2;
  const x = Math.max(region.x, Math.floor(region.x + left / scale - margin));
  const y = Math.max(region.y, Math.floor(region.y + top / scale - margin));
  const step = 1 / FIELD_SCALE;
  const width =
    Math.ceil((Math.min(region.x + region.width, region.x + right / scale + margin) - x) / step) *
    step;
  const height =
    Math.ceil((Math.min(region.y + region.height, region.y + bottom / scale + margin) - y) / step) *
    step;
  return { x, y, width, height };
}

async function encode(image: ImageData, quality: number) {
  const canvas = new OffscreenCanvas(image.width, image.height);
  canvas.getContext('2d')?.putImageData(image, 0, 0);
  const blob = await canvas.convertToBlob({ type: 'image/webp', quality });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function renderPiece(kind: string, backdrop: Backdrop, piece: BackdropPiece) {
  const blur =
    piece.cardScale === undefined
      ? backdrop.blur
      : (backdrop.blur * piece.cardScale.units) / piece.cardScale.blurredAt;
  const reach = getReachRegion(piece.anchor);
  const searchScale = 0.25;
  const region = findColouredRegion(
    await drawCoverage(piece.shapes, blur, reach, searchScale),
    reach,
    searchScale,
    backdrop.ramp,
  );
  const field = colourCoverage(
    await drawCoverage(piece.shapes, blur, region, FIELD_SCALE),
    backdrop.ramp,
  );
  const file = `${kind}-${piece.screens}-${piece.anchor}.webp`;
  const anchor = ANCHOR_POINTS[piece.anchor];
  const rendered: RenderedPiece = {
    file,
    screens: piece.screens,
    anchorX: anchor.x,
    anchorY: anchor.y,
    ...region,
    cardWidthUnits: piece.cardScale?.units ?? 0,
  };
  return { image: { file, base64: await encode(field, FIELD_QUALITY) }, piece: rendered };
}

// Grey fractal noise stretched towards black, as feTurbulence draws it at a density of 2, stitched so it tiles.
async function renderGrain() {
  const pixels = GRAIN_SIZE * GRAIN_DENSITY;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${pixels}"
    viewBox="0 0 ${GRAIN_SIZE} ${GRAIN_SIZE}">
    <filter id="grain" filterUnits="userSpaceOnUse" x="0" y="0" width="${GRAIN_SIZE}" height="${GRAIN_SIZE}"
      color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="4" stitchTiles="stitch" />
      <feColorMatrix values="2.6 0 0 0 -1.12  2.6 0 0 0 -1.12  2.6 0 0 0 -1.12  0 0 0 0 1" />
    </filter>
    <rect width="${GRAIN_SIZE}" height="${GRAIN_SIZE}" filter="url(#grain)" />
  </svg>`;
  const noise = await drawSvg(svg, pixels, pixels);
  const step = 255 / (GRAIN_LEVELS - 1);
  for (let index = 0; index < noise.data.length; index += 4) {
    const grey = Math.round(Math.round((noise.data[index] ?? 0) / step) * step);
    noise.data.set([grey, grey, grey, 255], index);
  }
  const file = 'grain.webp';
  return { image: { file, base64: await encode(noise, 1) }, grain: { file, size: GRAIN_SIZE } };
}

async function render(): Promise<RenderedWelcomeBackdrops> {
  const images: RenderedImage[] = [];
  const pieces: Record<string, RenderedPiece[]> = {};
  for (const [kind, backdrop] of Object.entries(BACKDROPS)) {
    pieces[kind] = [];
    for (const piece of backdrop.pieces) {
      const rendered = await renderPiece(kind, backdrop, piece);
      images.push(rendered.image);
      pieces[kind].push(rendered.piece);
    }
  }
  const { image, grain } = await renderGrain();
  images.push(image);
  return { images, manifest: { grain, pieces } };
}

export function installWelcomeBackdropsApi() {
  window.welcomeBackdrops = { render };
}
