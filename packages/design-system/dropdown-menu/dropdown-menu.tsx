import * as React from 'react';
import { Check, Search } from 'lucide-react';
import { Icon } from '../icon';
import { cn } from '../utils';
import { DropdownMenu as DropdownMenuPrimitive } from 'radix-ui';

interface DropdownMenuProps extends React.ComponentProps<typeof DropdownMenuPrimitive.Root> {}

function DropdownMenu({ ...props }: DropdownMenuProps) {
  return <DropdownMenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

interface DropdownMenuTriggerProps extends React.ComponentProps<
  typeof DropdownMenuPrimitive.Trigger
> {}

function DropdownMenuTrigger({ ...props }: DropdownMenuTriggerProps) {
  return <DropdownMenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />;
}

function focusTrigger(content: EventTarget | null, isFocusVisible: boolean) {
  if (!(content instanceof HTMLElement)) return;
  const triggerId = content.getAttribute('aria-labelledby');
  const trigger = triggerId === null ? null : document.getElementById(triggerId);
  trigger?.focus({ preventScroll: true, focusVisible: isFocusVisible });
}

// A closing menu fades where it stands, though its trigger moves.
function pinOnClose(content: HTMLDivElement | null) {
  const wrapper = content?.parentElement;
  if (!content || !wrapper) return;
  let pinnedStyle: string | null = null;
  const observer = new MutationObserver(() => {
    if (content.dataset['state'] !== 'closed') {
      pinnedStyle = null;
      return;
    }
    pinnedStyle ??= wrapper.style.cssText;
    if (wrapper.style.cssText !== pinnedStyle) wrapper.style.cssText = pinnedStyle;
  });
  observer.observe(content, { attributes: true, attributeFilter: ['data-state'] });
  observer.observe(wrapper, { attributes: true, attributeFilter: ['style'] });
  return () => observer.disconnect();
}

// A tap's click lands once the menu is gone, on whatever is under the finger, so it is dropped.
function swallowNextClick() {
  const swallow = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  const stop = () => {
    window.removeEventListener('click', swallow, true);
    window.removeEventListener('pointerdown', stop, true);
  };
  window.addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => window.addEventListener('pointerdown', stop, { capture: true, once: true }));
}

interface DropdownMenuContentProps extends Omit<
  React.ComponentProps<typeof DropdownMenuPrimitive.Content>,
  'ref'
> {}

function DropdownMenuContent({
  className,
  align = 'end',
  sideOffset = 6,
  onCloseAutoFocus,
  onKeyDownCapture,
  onPointerDownCapture,
  onPointerDownOutside,
  ...props
}: DropdownMenuContentProps) {
  const isClosedByPointerRef = React.useRef(false);
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        ref={pinOnClose}
        data-slot="dropdown-menu-content"
        align={align}
        sideOffset={sideOffset}
        onKeyDownCapture={event => {
          isClosedByPointerRef.current = false;
          onKeyDownCapture?.(event);
        }}
        onPointerDownCapture={event => {
          isClosedByPointerRef.current = true;
          onPointerDownCapture?.(event);
        }}
        onPointerDownOutside={event => {
          isClosedByPointerRef.current = true;
          onPointerDownOutside?.(event);
          if (event.detail.originalEvent.pointerType !== 'mouse') swallowNextClick();
        }}
        onCloseAutoFocus={event => {
          onCloseAutoFocus?.(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          focusTrigger(event.currentTarget, !isClosedByPointerRef.current);
        }}
        className={cn(
          'z-overlay min-w-48 origin-(--radix-dropdown-menu-content-transform-origin) rounded-xl bg-overlay p-1.5 text-body text-fg shadow-popover ease-out-quint data-[state=closed]:animate-out data-[state=closed]:animation-duration-xs data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:animation-duration-md data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

interface DropdownMenuGroupProps extends React.ComponentProps<typeof DropdownMenuPrimitive.Group> {}

function DropdownMenuGroup({ ...props }: DropdownMenuGroupProps) {
  return <DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
}

interface DropdownMenuSeparatorProps extends React.ComponentProps<
  typeof DropdownMenuPrimitive.Separator
> {}

function DropdownMenuSeparator({ className, ...props }: DropdownMenuSeparatorProps) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn('-mx-1.5 my-1.5 h-px bg-line', className)}
      {...props}
    />
  );
}

interface DropdownMenuItemProps extends React.ComponentProps<typeof DropdownMenuPrimitive.Item> {}

function DropdownMenuItem({ className, ...props }: DropdownMenuItemProps) {
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      className={cn(
        'flex h-7 cursor-pointer items-center gap-2 rounded-md px-2.5 select-none focus-visible:shadow-none data-disabled:cursor-not-allowed data-disabled:opacity-50 data-highlighted:bg-selected max-sm:h-11 [&_svg]:icon-sm [&_svg]:shrink-0 [&_svg]:text-fg-muted',
        className,
      )}
      {...props}
    />
  );
}

interface DropdownMenuCheckboxItemProps extends React.ComponentProps<
  typeof DropdownMenuPrimitive.CheckboxItem
> {}

function DropdownMenuCheckboxItem({
  className,
  children,
  ...props
}: DropdownMenuCheckboxItemProps) {
  return (
    <DropdownMenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      className={cn(
        'relative flex h-7 cursor-pointer items-center rounded-md pr-3 pl-8 select-none focus-visible:shadow-none data-highlighted:bg-selected max-sm:h-11',
        className,
      )}
      {...props}
    >
      <span className="absolute left-2.5 flex size-3.5 items-center justify-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <Icon
            icon={Check}
            size="sm"
            className="animate-in ease-out-quint animation-duration-md zoom-in-50 fade-in"
          />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.CheckboxItem>
  );
}

interface DropdownMenuLabelProps extends React.ComponentProps<typeof DropdownMenuPrimitive.Label> {}

function DropdownMenuLabel({ className, ...props }: DropdownMenuLabelProps) {
  return (
    <DropdownMenuPrimitive.Label
      data-slot="dropdown-menu-label"
      className={cn('px-2.5 pt-1.5 pb-1 text-caption text-fg-muted', className)}
      {...props}
    />
  );
}

interface DropdownMenuRadioGroupProps extends React.ComponentProps<
  typeof DropdownMenuPrimitive.RadioGroup
> {}

function DropdownMenuRadioGroup({ ...props }: DropdownMenuRadioGroupProps) {
  return <DropdownMenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props} />;
}

interface DropdownMenuRadioItemProps extends React.ComponentProps<
  typeof DropdownMenuPrimitive.RadioItem
> {}

function DropdownMenuRadioItem({ className, children, ...props }: DropdownMenuRadioItemProps) {
  return (
    <DropdownMenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      className={cn(
        'relative flex h-7 cursor-pointer items-center rounded-md pr-3 pl-8 select-none focus-visible:shadow-none data-highlighted:bg-selected max-sm:h-11',
        className,
      )}
      {...props}
    >
      <span className="absolute left-2.5 flex size-3.5 items-center justify-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <Icon
            icon={Check}
            size="sm"
            className="animate-in ease-out-quint animation-duration-md zoom-in-50 fade-in"
          />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.RadioItem>
  );
}

const ITEM_SELECTOR = '[role^="menuitem"]:not([data-disabled])';
const SEARCH_KEYS = ['ArrowDown', 'ArrowUp', 'Escape', 'Tab'];

function checkHasShortcutModifier(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey;
}

function checkIsTypingKey(key: string): boolean {
  return (key.length === 1 && key !== ' ') || key === 'Backspace';
}

function useScrollEdges() {
  const [hasMoreAbove, setHasMoreAbove] = React.useState(false);
  const [hasMoreBelow, setHasMoreBelow] = React.useState(false);

  function observeScroller(scroller: HTMLDivElement) {
    const update = () => {
      const end = scroller.scrollHeight - scroller.clientHeight;
      setHasMoreAbove(scroller.scrollTop > 1);
      setHasMoreBelow(scroller.scrollTop < end - 1);
    };
    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(scroller);
    for (const child of scroller.children) resizeObserver.observe(child);
    scroller.addEventListener('scroll', update, { passive: true });
    return () => {
      resizeObserver.disconnect();
      scroller.removeEventListener('scroll', update);
    };
  }

  return { hasMoreAbove, hasMoreBelow, scrollerRef: observeScroller };
}

interface DropdownMenuScrollAreaProps extends React.ComponentProps<'div'> {}

function DropdownMenuScrollArea({ className, ...props }: DropdownMenuScrollAreaProps) {
  const { hasMoreAbove, hasMoreBelow, scrollerRef } = useScrollEdges();
  return (
    <div data-slot="dropdown-menu-scroll-area" className="relative">
      <div
        ref={scrollerRef}
        className={cn('max-h-40 overflow-y-auto overscroll-contain max-sm:max-h-55', className)}
        {...props}
      />
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 h-6 bg-linear-to-b from-overlay transition-opacity max-sm:h-10',
          !hasMoreAbove && 'opacity-0',
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-linear-to-t from-overlay transition-opacity max-sm:h-10',
          !hasMoreBelow && 'opacity-0',
        )}
      />
    </div>
  );
}

interface DropdownMenuSearchProps extends React.ComponentProps<'input'> {}

function DropdownMenuSearch({ className, onKeyDown, ...props }: DropdownMenuSearchProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const input = inputRef.current;
    const content = input?.closest<HTMLElement>('[data-radix-menu-content]');
    if (!input || !content) return;
    const frame = window.matchMedia('(pointer: fine)').matches
      ? requestAnimationFrame(() => input.focus())
      : null;
    const sendKeyToSearch = (event: KeyboardEvent) => {
      if (event.target === input || checkHasShortcutModifier(event)) return;
      const isTyping = checkIsTypingKey(event.key);
      const isUpFromFirstItem =
        event.key === 'ArrowUp' && event.target === content.querySelector(ITEM_SELECTOR);
      if (!isTyping && !isUpFromFirstItem) return;
      event.stopPropagation();
      if (isUpFromFirstItem) event.preventDefault();
      input.focus();
    };
    content.addEventListener('keydown', sendKeyToSearch, true);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      content.removeEventListener('keydown', sendKeyToSearch, true);
    };
  }, []);

  return (
    <div
      data-slot="dropdown-menu-search"
      className="-mx-1.5 -mt-1.5 mb-0.5 flex h-9 items-center gap-2 px-4 max-sm:h-11"
    >
      <Icon icon={Search} size="sm" tone="muted" className="shrink-0" />
      <input
        ref={inputRef}
        type="search"
        className={cn(
          'h-full min-w-0 flex-1 bg-transparent text-fg placeholder:text-fg-muted focus-visible:shadow-none [&::-webkit-search-cancel-button]:hidden',
          className,
        )}
        onKeyDown={event => {
          onKeyDown?.(event);
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            event.currentTarget
              .closest('[data-radix-menu-content]')
              ?.querySelector<HTMLElement>(ITEM_SELECTOR)
              ?.focus();
          } else if (!SEARCH_KEYS.includes(event.key)) {
            event.stopPropagation();
          }
        }}
        {...props}
      />
    </div>
  );
}

interface DropdownMenuEmptyProps extends React.ComponentProps<'div'> {}

function DropdownMenuEmpty({ className, ...props }: DropdownMenuEmptyProps) {
  return (
    <div
      data-slot="dropdown-menu-empty"
      className={cn('px-2.5 py-6 text-center text-fg-muted', className)}
      {...props}
    />
  );
}

export {
  DropdownMenu as Root,
  DropdownMenuTrigger as Trigger,
  DropdownMenuContent as Content,
  DropdownMenuGroup as Group,
  DropdownMenuSeparator as Separator,
  DropdownMenuItem as Item,
  DropdownMenuCheckboxItem as CheckboxItem,
  DropdownMenuLabel as Label,
  DropdownMenuRadioGroup as RadioGroup,
  DropdownMenuRadioItem as RadioItem,
  DropdownMenuScrollArea as ScrollArea,
  DropdownMenuSearch as Search,
  DropdownMenuEmpty as Empty,
};
