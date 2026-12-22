import * as React from 'react';
import { Slot } from 'radix-ui';
import { useHeightProperty } from '../hooks/use-height-property';
import { SlidingPill } from '../sliding-pill';
import { tv } from '../utils';

const dockVariants = tv({
  slots: {
    root: 'pointer-events-none fixed inset-x-0 bottom-dock z-floating flex justify-center pr-safe-dock pl-safe',
    row: 'flex min-w-0 gap-2 px-3 *:pointer-events-auto max-sm:flex-1 max-sm:gap-1.5 max-sm:px-2',
    bar: 'min-w-0 rounded-full bg-overlay p-1 shadow-dock supports-backdrop-filter:bg-glass-overlay supports-backdrop-filter:backdrop-blur-xl supports-backdrop-filter:backdrop-saturate-150 max-sm:flex-1',
    track: 'relative',
    list: 'flex items-center gap-0.5 max-sm:gap-0',
    slot: 'min-w-0 max-sm:flex-1',
    item: 'relative flex h-12 flex-col items-center justify-center gap-0.5 rounded-full px-3 text-nav-xs font-medium transition-[color,background-color,scale] duration-sm active:scale-[0.97] max-sm:px-0 sm:min-w-16 forced-colors:underline-offset-4',
    label: 'max-w-full truncate',
    action:
      'flex size-14 shrink-0 items-center justify-center rounded-full bg-overlay text-fg-secondary shadow-dock transition-[color,background-color,scale] duration-sm hover:text-fg focus-visible:shadow-focus active:scale-[0.97] supports-backdrop-filter:bg-glass-overlay supports-backdrop-filter:backdrop-blur-xl supports-backdrop-filter:backdrop-saturate-150',
  },
  variants: {
    isActive: {
      true: { item: 'text-fg forced-colors:underline' },
      false: { item: 'text-fg-secondary hover:bg-hover hover:text-fg' },
    },
    hasIconPop: {
      true: { item: 'motion-safe:[&_svg]:animate-dock-pop' },
    },
  },
});

interface DockProps {
  children: React.ReactNode;
}

function Dock({ children }: DockProps) {
  const rowRef = useHeightProperty('--dock-height');
  const { root, row } = dockVariants();
  return (
    <div data-slot="dock" className={root()}>
      <div ref={rowRef} className={row()}>
        {children}
      </div>
    </div>
  );
}

interface DockBarProps extends Omit<React.ComponentProps<'nav'>, 'className'> {}

function DockBar({ children, ...props }: DockBarProps) {
  const { bar, track, list } = dockVariants();
  return (
    <nav data-slot="dock-bar" className={bar()} {...props}>
      <div className={track()}>
        <SlidingPill activeSelector="[data-active]" tone="selected" />
        <ul className={list()}>{children}</ul>
      </div>
    </nav>
  );
}

interface DockItemProps {
  isActive: boolean;
  children: React.ReactNode;
}

function DockItem({ isActive, children }: DockItemProps) {
  const [hasBeenIdle, setHasBeenIdle] = React.useState(!isActive);
  if (!isActive && !hasBeenIdle) setHasBeenIdle(true);
  const { slot, item } = dockVariants({ isActive, hasIconPop: isActive && hasBeenIdle });
  return (
    <li className={slot()}>
      <Slot.Root data-slot="dock-item" data-active={isActive || undefined} className={item()}>
        {children}
      </Slot.Root>
    </li>
  );
}

interface DockLabelProps {
  children: React.ReactNode;
}

function DockLabel({ children }: DockLabelProps) {
  return (
    <span data-slot="dock-label" className={dockVariants().label()}>
      {children}
    </span>
  );
}

interface DockActionProps extends Omit<React.ComponentProps<'button'>, 'className'> {}

function DockAction({ type = 'button', ...props }: DockActionProps) {
  return (
    <button data-slot="dock-action" type={type} className={dockVariants().action()} {...props} />
  );
}

export { Dock as Root, DockBar as Bar, DockItem as Item, DockLabel as Label, DockAction as Action };
