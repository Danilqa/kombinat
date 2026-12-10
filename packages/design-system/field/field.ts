import { textVariants } from '../primitives/text/text-variants';
import { tv } from '../utils';

export const fieldVariants = tv({
  extend: textVariants,
  variants: {
    look: {
      field:
        'h-8 w-full rounded-md border border-line bg-page px-2.5 text-body-sm text-fg tabular-nums placeholder:text-fg-faint focus-visible:border-line-strong aria-invalid:border-negative max-sm:h-11',
      bare: 'bg-transparent text-fg placeholder:text-fg-muted focus-visible:shadow-none',
    },
    isMono: {
      true: 'font-mono',
      false: '',
    },
    hasChevron: {
      true: 'appearance-none pr-8',
      false: '',
    },
  },
  defaultVariants: { look: 'field' },
});
