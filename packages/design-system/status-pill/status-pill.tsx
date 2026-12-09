import type { ComponentProps } from 'react';
import { Slot } from 'radix-ui';
import { tv } from '../utils';

type StatusPillTone = 'muted' | 'warning';

const statusPillVariants = tv({
  base: 'flex h-8 items-center gap-1.5 rounded-full px-2.5 text-body-sm tabular-nums transition-colors hover:bg-hover hover:text-fg data-[state=open]:bg-overlay',
  variants: {
    tone: {
      muted: 'text-fg-muted',
      warning: 'text-warning',
    },
  },
});

interface StatusPillProps extends ComponentProps<'button'> {
  tone?: StatusPillTone;
  asChild?: boolean;
}

export function StatusPill({
  tone = 'muted',
  asChild = false,
  className,
  ...props
}: StatusPillProps) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp data-slot="status-pill" className={statusPillVariants({ tone, className })} {...props} />
  );
}
