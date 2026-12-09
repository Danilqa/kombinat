import { boxVariants } from '../box/box-variants';
import { tv } from '../utils';

const stackLayout = {
  gap: {
    '0': 'gap-0',
    '0.5': 'gap-0.5',
    '1': 'gap-1',
    '1.5': 'gap-1.5',
    '2': 'gap-2',
    '2.5': 'gap-2.5',
    '3': 'gap-3',
    '4': 'gap-4',
    '5': 'gap-5',
    '6': 'gap-6',
    '8': 'gap-8',
    '10': 'gap-10',
    '12': 'gap-12',
  },
  align: {
    start: 'items-start',
    center: 'items-center',
    end: 'items-end',
    baseline: 'items-baseline',
    stretch: 'items-stretch',
  },
  justify: {
    start: 'justify-start',
    center: 'justify-center',
    end: 'justify-end',
    between: 'justify-between',
  },
  isWrapping: {
    true: 'flex-wrap',
    false: '',
  },
};

export const hStackVariants = tv({ extend: boxVariants, base: 'flex', variants: stackLayout });

export const vStackVariants = tv({
  extend: boxVariants,
  base: 'flex flex-col',
  variants: stackLayout,
});
