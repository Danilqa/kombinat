import {
  clsx,
  createTV,
  extendTailwindMerge,
  type CnOptions,
  type TWMergeConfig,
} from 'tailwind-variants/config';

const LAYERS = [
  'behind',
  'fade',
  'marker',
  'raised',
  'sticky',
  'header',
  'floating',
  'overlay',
  'skip-link',
];

const DURATIONS = ['xs', 'sm', 'md', 'lg', 'xl'];

const checkIsSafeSpacing = (value: string): boolean => /^safe-\d+(?:\.\d+)?$/.test(value);

// Without its name here, tailwind-merge takes a custom class for a colour or does not know it at
// all, and keeps both of two classes that set the same property.
const twMergeConfig = {
  extend: {
    // The custom keys of each @theme namespace in the stylesheets.
    theme: {
      animate: [
        'soft-pulse',
        'smoke-drift',
        'status-pop',
        'worker-peek-up',
        'worker-peek-left',
        'worker-peek-right',
        'worker-pop',
        'title-flow',
        'backdrop-drift',
        'conveyor-belt',
        'conveyor-roller',
      ],
      container: ['page'],
      ease: ['out-quint'],
      radius: ['xl-inner'],
      shadow: [
        'popover',
        'panel',
        'focus',
        'stripe-positive',
        'stripe-negative',
        'stripe-warning',
        'stripe-info',
        'stripe-neutral',
        'outline-negative',
        'highlight',
        'row',
        'row-start',
        'row-end',
        'row',
        'row-start',
        'row-end',
        'dock',
      ],
      text: [
        'title-lg',
        'title-md',
        'title-sm',
        'body',
        'body-sm',
        'caption',
        'nav',
        'nav-sm',
        'nav-xs',
        'display',
        'hero',
      ],
    },
    // The @utility classes of the stylesheet and of tw-animate-css.
    classGroups: {
      animate: [{ animate: ['in', 'out'] }],
      top: [
        {
          top: ['below-app-header', 'below-page-header', 'below-page-header-gap', 'below-headers'],
        },
      ],
      bottom: [{ bottom: [checkIsSafeSpacing, 'dock', 'above-dock'] }],
      pt: [{ pt: ['safe'] }],
      pr: [{ pr: ['safe', 'safe-drawer', 'safe-dock'] }],
      pl: [{ pl: ['safe'] }],
      pb: [{ pb: [checkIsSafeSpacing, 'dock', 'above-dock'] }],
      'max-w': [{ 'max-w': ['screen-inset', 'bubble'] }],
      'max-h': [{ 'max-h': ['floating', 'below-page-header'] }],
      'min-h': [{ 'min-h': ['editor'] }],
      'grid-cols': [{ 'grid-cols': ['fit-fill', 'fill-fit', 'main-aside', 'rail-main'] }],
      h: [{ h: ['reading-rail'] }],
      'vertical-align': [{ align: ['icon'] }],
      z: [{ z: LAYERS }],
      duration: [{ duration: DURATIONS }],
      delay: [{ delay: DURATIONS }],
      'animation-duration': [{ 'animation-duration': DURATIONS }],
      'icon-size': [{ icon: ['2xs', 'xs', 'sm', 'md', 'lg'] }],
      'icon-lh': ['icon-lh'],
      'text-box': ['text-box-cap'],
      'bg-image': [{ bg: ['brand-flow'] }],
    },
    conflictingClassGroups: {
      'icon-size': ['size', 'w', 'h'],
      size: ['icon-size'],
      w: ['icon-size'],
      h: ['icon-size'],
    },
  },
} satisfies TWMergeConfig;

const twMerge = extendTailwindMerge(twMergeConfig);

export const tv = createTV({ twMergeConfig });

export function cn(...inputs: CnOptions): string {
  return twMerge(clsx(...inputs));
}
