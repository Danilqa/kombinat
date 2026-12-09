import { boxVariants } from '../box/box-variants';
import { tv } from '../../utils';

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
  gapX: {
    '0': 'gap-x-0',
    '0.5': 'gap-x-0.5',
    '1': 'gap-x-1',
    '1.5': 'gap-x-1.5',
    '2': 'gap-x-2',
    '2.5': 'gap-x-2.5',
    '3': 'gap-x-3',
    '4': 'gap-x-4',
    '5': 'gap-x-5',
    '6': 'gap-x-6',
    '8': 'gap-x-8',
    '10': 'gap-x-10',
    '12': 'gap-x-12',
  },
  gapY: {
    '0': 'gap-y-0',
    '0.5': 'gap-y-0.5',
    '1': 'gap-y-1',
    '1.5': 'gap-y-1.5',
    '2': 'gap-y-2',
    '2.5': 'gap-y-2.5',
    '3': 'gap-y-3',
    '4': 'gap-y-4',
    '5': 'gap-y-5',
    '6': 'gap-y-6',
    '8': 'gap-y-8',
    '10': 'gap-y-10',
    '12': 'gap-y-12',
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
