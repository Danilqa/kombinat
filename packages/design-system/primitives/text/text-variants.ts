import { tv } from '../../utils';

export const textVariants = tv({
  variants: {
    variant: {
      display: 'text-display',
      'title-lg': 'text-title-lg',
      'title-md': 'text-title-md',
      'title-sm': 'text-title-sm',
      body: 'text-body',
      'body-sm': 'text-body-sm',
      'body-sm-relaxed': 'text-body-sm/relaxed',
      caption: 'text-caption',
      nav: 'text-nav',
      'nav-sm': 'text-nav-sm',
      eyebrow: 'eyebrow',
    },
    tone: {
      fg: 'text-fg',
      prose: 'text-fg-prose',
      secondary: 'text-fg-secondary',
      muted: 'text-fg-muted',
      faint: 'text-fg-faint',
      positive: 'text-positive',
      negative: 'text-negative',
      warning: 'text-warning',
      info: 'text-info',
      page: 'text-page',
    },
    weight: {
      normal: 'font-normal',
      medium: 'font-medium',
      semibold: 'font-semibold',
    },
    font: {
      sans: 'font-sans',
      mono: 'font-mono',
    },
    leading: {
      tight: 'leading-4',
      snug: 'leading-4.5',
    },
    isNumeric: {
      true: 'tabular-nums',
      false: '',
    },
    hoverTone: {
      fg: 'hover:text-fg',
    },
    // Fades with the hover of its group, such as a table row's outline.
    groupHoverTone: {
      fg: 'transition-colors duration-sm group-hover:text-fg',
      secondary: 'transition-colors duration-sm group-hover:text-fg-secondary',
    },
    isUnderlined: {
      true: 'underline',
      false: '',
    },
    hasHoverUnderline: {
      true: 'underline-offset-4 hover:underline',
      false: '',
    },
  },
});
