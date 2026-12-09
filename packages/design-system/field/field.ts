import { tv } from '../utils';

export const fieldVariants = tv({
  base: 'h-8 w-full rounded-md border border-line bg-page px-2.5 text-body-sm text-fg tabular-nums placeholder:text-fg-faint focus-visible:border-line-strong aria-invalid:border-negative max-sm:h-11',
  variants: {
    isMono: {
      true: 'font-mono',
      false: '',
    },
    hasChevron: {
      true: 'appearance-none pr-8',
      false: '',
    },
  },
});
