import * as React from 'react';
import { Command as CommandPrimitive, useCommandState } from 'cmdk';
import { cn, tv } from '../utils';
import { Spinner } from '../spinner';
import { Dialog as DialogPrimitive } from 'radix-ui';

interface CommandDialogProps extends React.ComponentProps<typeof DialogPrimitive.Root> {
  title: string;
}

function CommandDialog({ title, children, ...props }: CommandDialogProps) {
  const returnFocusRef = React.useRef<HTMLElement | null>(null);
  const isOpen = props.open === true;
  // Lets the stylesheet dim the scrollbar's room with the scrim. A rule on `html:has()` would check
  // the whole page each time focus or an open state changes anywhere.
  React.useLayoutEffect(() => {
    if (!isOpen) return;
    document.documentElement.setAttribute('data-search-open', '');
    return () => document.documentElement.removeAttribute('data-search-open');
  }, [isOpen]);
  return (
    <DialogPrimitive.Root {...props}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          data-slot="command-overlay"
          className="fixed inset-0 z-overlay bg-scrim data-[state=closed]:animate-out data-[state=closed]:duration-xs data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
        />
        <DialogPrimitive.Content
          data-slot="command-dialog"
          aria-describedby={undefined}
          onOpenAutoFocus={() => {
            const { activeElement } = document;
            returnFocusRef.current = activeElement instanceof HTMLElement ? activeElement : null;
          }}
          onCloseAutoFocus={event => {
            event.preventDefault();
            if (document.activeElement === document.body) returnFocusRef.current?.focus();
          }}
          className="fixed top-[15vh] left-1/2 z-overlay w-[min(40rem,calc(100%-1.5rem))] -translate-x-1/2 overflow-hidden rounded-xl border border-line bg-raised text-fg shadow-popover ease-out-quint data-[state=closed]:animate-out data-[state=closed]:duration-xs data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 max-sm:top-[calc(--spacing(3)+env(safe-area-inset-top))]"
        >
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

type CommandSize = 'large' | 'small';

const CommandSizeContext = React.createContext<CommandSize>('large');

const commandVariants = tv({
  slots: {
    input:
      'w-full border-b border-line bg-transparent font-normal text-fg placeholder:text-fg-muted focus-visible:shadow-none',
    empty: 'm-1.5 px-3 text-center text-body text-fg-muted',
    list: 'scroll-py-1.5 overflow-x-hidden overflow-y-auto overscroll-contain p-1.5',
  },
  variants: {
    size: {
      large: { input: 'h-14 px-4 text-title-md', empty: 'py-10', list: 'max-h-[min(26rem,60vh)]' },
      small: { input: 'h-10 px-3 text-body', empty: 'py-6', list: 'max-h-[min(20rem,50vh)]' },
    },
  },
});

interface CommandProps extends React.ComponentProps<typeof CommandPrimitive> {
  size?: CommandSize;
}

function Command({ className, size = 'large', ...props }: CommandProps) {
  return (
    <CommandSizeContext value={size}>
      <CommandPrimitive data-slot="command" className={cn('flex flex-col', className)} {...props} />
    </CommandSizeContext>
  );
}

interface CommandHeaderProps extends React.ComponentProps<'div'> {}

function CommandHeader({ className, ...props }: CommandHeaderProps) {
  return (
    <div
      data-slot="command-header"
      className={cn('flex items-center justify-between gap-3 px-3 pt-3 pb-1', className)}
      {...props}
    />
  );
}

interface CommandInputProps extends React.ComponentProps<typeof CommandPrimitive.Input> {}

function CommandInput({ className, ...props }: CommandInputProps) {
  const size = React.use(CommandSizeContext);
  return (
    <CommandPrimitive.Input
      data-slot="command-input"
      className={commandVariants({ size }).input({ className })}
      {...props}
    />
  );
}

interface CommandListProps extends React.ComponentProps<typeof CommandPrimitive.List> {}

function CommandList({ className, ...props }: CommandListProps) {
  const isEmpty = useCommandState(state => state.filtered.count === 0);
  const size = React.use(CommandSizeContext);
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      hidden={isEmpty}
      className={commandVariants({ size }).list({ className })}
      {...props}
    />
  );
}

interface CommandEmptyProps extends React.ComponentProps<typeof CommandPrimitive.Empty> {}

function CommandEmpty({ className, ...props }: CommandEmptyProps) {
  const size = React.use(CommandSizeContext);
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className={commandVariants({ size }).empty({ className })}
      {...props}
    />
  );
}

interface CommandLoadingProps extends React.ComponentProps<'div'> {}

function CommandLoading({ className, children, ...props }: CommandLoadingProps) {
  return (
    <div
      data-slot="command-loading"
      role="presentation"
      className={cn('m-1.5 px-2.5 py-2 text-body text-fg-muted', className)}
      {...props}
    >
      <span className="flex items-center gap-2">
        <Spinner />
        {children}
      </span>
    </div>
  );
}

interface CommandGroupProps extends React.ComponentProps<typeof CommandPrimitive.Group> {}

function CommandGroup({ className, ...props }: CommandGroupProps) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn(
        'not-first:mt-1.5 **:[[cmdk-group-heading]]:px-2.5 **:[[cmdk-group-heading]]:pt-1.5 **:[[cmdk-group-heading]]:pb-1 **:[[cmdk-group-heading]]:text-caption **:[[cmdk-group-heading]]:text-fg-muted',
        className,
      )}
      {...props}
    />
  );
}

interface CommandItemProps extends React.ComponentProps<typeof CommandPrimitive.Item> {}

function CommandItem({ className, ...props }: CommandItemProps) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        "flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5 text-body text-fg-secondary select-none data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50 data-[selected=true]:bg-neutral-soft data-[selected=true]:text-fg max-sm:min-h-11 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-']):not([class*='icon-'])]:icon-md [&_svg:not([class*='text-'])]:text-fg-muted",
        className,
      )}
      {...props}
    />
  );
}

export {
  Command as Root,
  CommandDialog as Dialog,
  CommandHeader as Header,
  CommandInput as Input,
  CommandList as List,
  CommandEmpty as Empty,
  CommandLoading as Loading,
  CommandGroup as Group,
  CommandItem as Item,
};
