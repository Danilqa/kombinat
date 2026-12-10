import type { ReactNode } from 'react';
import { Slot } from 'radix-ui';
import { tv } from '../utils';

const navPillVariants = tv({
  base: 'relative flex h-8 items-center gap-1.5 rounded-full px-3 text-nav font-medium transition-[color,background-color,scale] duration-sm active:scale-[0.97] forced-colors:underline-offset-4',
  variants: {
    isActive: {
      true: 'text-fg forced-colors:underline',
      false: 'text-fg-muted hover:bg-hover hover:text-fg',
    },
  },
});

interface NavPillProps {
  isActive: boolean;
  children: ReactNode;
  className?: string;
}

export function NavPill({ isActive, children, className }: NavPillProps) {
  return (
    <Slot.Root data-slot="nav-pill" className={navPillVariants({ isActive, className })}>
      {children}
    </Slot.Root>
  );
}
