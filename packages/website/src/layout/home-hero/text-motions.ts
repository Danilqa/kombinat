import type { CSSProperties } from 'react';

interface TextMotionStyle extends CSSProperties {
  '--text-in-y': string;
  '--text-in-duration': string;
  '--text-in-ease': string;
  '--text-stagger': string;
  '--text-out-y': string;
  '--text-out-duration': string;
  '--text-out-ease': string;
}

export interface TextMotion {
  holdMs: number;
  style: TextMotionStyle;
}

const EASE = 'cubic-bezier(0.25, 0.1, 0.25, 1)';
const EASE_OUT = 'cubic-bezier(0, 0, 0.58, 1)';

export const WORDS_MOTION: TextMotion = {
  holdMs: 2600,
  style: {
    '--text-in-y': '20%',
    '--text-in-duration': '1s',
    '--text-in-ease': EASE,
    '--text-stagger': '30ms',
    '--text-out-y': '0px',
    '--text-out-duration': '300ms',
    '--text-out-ease': EASE_OUT,
  },
};
