import {
  createContext,
  use,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
} from 'react';
import { cn, tv } from '../utils';
import { useHasUserInput } from './use-has-user-input';

const DEFAULT_REACH = 2;
const FOCUSABLE_DISTANCE_SHARE = 0.21;

interface WheelNavContextValue {
  current: number;
  reach: number;
  isAnimated: boolean;
}

const WheelNavContext = createContext<WheelNavContextValue>({
  current: 0,
  reach: DEFAULT_REACH,
  isAnimated: false,
});

function getReach(wheel: HTMLElement): number {
  const style = getComputedStyle(wheel);
  const pitch = parseFloat(style.getPropertyValue('--wheel-pitch'));
  const gap = parseFloat(style.getPropertyValue('--wheel-gap'));
  return Math.max(0, Math.floor((wheel.clientHeight * FOCUSABLE_DISTANCE_SHARE - gap) / pitch));
}

interface WheelNavProps extends ComponentProps<'nav'> {
  current: number;
}

function WheelNav({ current, className, children, ...props }: WheelNavProps) {
  const wheelRef = useRef<HTMLDivElement>(null);
  const [reach, setReach] = useState(DEFAULT_REACH);
  const isAnimated = useHasUserInput();

  useLayoutEffect(() => {
    const wheel = wheelRef.current;
    if (!wheel) return;
    const observer = new ResizeObserver(() => setReach(getReach(wheel)));
    observer.observe(wheel);
    return () => observer.disconnect();
  }, []);

  return (
    <nav
      data-slot="wheel-nav"
      className={cn('flex h-full flex-col justify-center', className)}
      {...props}
    >
      <div ref={wheelRef} className="relative -mx-2 wheel-nav overflow-y-clip px-2">
        <WheelNavContext value={{ current, reach, isAnimated }}>{children}</WheelNavContext>
      </div>
    </nav>
  );
}

interface WheelNavListProps extends ComponentProps<'ol'> {}

function WheelNavList({ className, ...props }: WheelNavListProps) {
  return (
    <ol
      data-slot="wheel-nav-list"
      className={cn('absolute inset-x-2 top-1/2 h-lh -translate-y-1/2 text-body', className)}
      {...props}
    />
  );
}

const wheelNavItemVariants = tv({
  slots: {
    row: 'absolute inset-x-0 top-0 flex h-lh wheel-nav-offset items-center',
    button:
      '-mx-1.5 inline-flex h-7 items-center gap-3 rounded-sm px-1.5 text-start whitespace-nowrap',
  },
  variants: {
    isCurrent: {
      true: { button: 'text-fg' },
      false: { button: 'text-fg-muted hover:text-fg' },
    },
    isAnimated: {
      true: {
        row: 'transition-transform duration-xl ease-out-quint',
        button: 'transition-colors duration-xl ease-out-quint hover:duration-sm',
      },
      false: '',
    },
  },
});

interface WheelNavRowStyle extends CSSProperties {
  '--wheel-offset': number;
}

interface WheelNavItemProps extends Omit<ComponentProps<'button'>, 'aria-current'> {
  index: number;
}

function WheelNavItem({ index, className, ...props }: WheelNavItemProps) {
  const { current, reach, isAnimated } = use(WheelNavContext);
  const offset = index - current;
  const isCurrent = offset === 0;
  const rowStyle: WheelNavRowStyle = { '--wheel-offset': offset };
  const { row, button } = wheelNavItemVariants({ isCurrent, isAnimated });
  return (
    <li data-slot="wheel-nav-item" className={row()} style={rowStyle}>
      <button
        type="button"
        aria-current={isCurrent || undefined}
        tabIndex={Math.abs(offset) > reach ? -1 : undefined}
        className={button({ className })}
        {...props}
      />
    </li>
  );
}

export { WheelNav as Root, WheelNavList as List, WheelNavItem as Item };
