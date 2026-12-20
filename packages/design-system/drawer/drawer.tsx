import { Icon } from '../icon';
import * as React from 'react';
import { PanelRightClose, X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { isMatching } from 'ts-pattern';
import { Button } from '../button';
import { cn, tv } from '../utils';

type DrawerVariant = 'overlay' | 'push';

const DrawerVariantContext = React.createContext<DrawerVariant>('overlay');

interface DrawerProps extends React.ComponentProps<typeof DialogPrimitive.Root> {
  variant?: DrawerVariant;
}

function Drawer({
  modal = false,
  variant = 'overlay',
  open,
  defaultOpen = false,
  ...props
}: DrawerProps) {
  const [isUncontrolledOpen, setIsUncontrolledOpen] = React.useState(defaultOpen);
  const isOpen = open ?? isUncontrolledOpen;
  const isPushing = isOpen && isMatching('push', variant);

  // Before the paint, so a page that opens with the drawer open makes room from its first frame.
  React.useLayoutEffect(() => {
    if (!isPushing) return;
    document.documentElement.dataset['drawerPush'] = '';
    return () => {
      delete document.documentElement.dataset['drawerPush'];
    };
  }, [isPushing]);

  return (
    <DrawerVariantContext value={variant}>
      <DialogPrimitive.Root
        {...props}
        modal={modal}
        open={isOpen}
        onOpenChange={isNextOpen => {
          setIsUncontrolledOpen(isNextOpen);
          props.onOpenChange?.(isNextOpen);
        }}
      />
    </DrawerVariantContext>
  );
}

interface DrawerTriggerProps extends React.ComponentProps<typeof DialogPrimitive.Trigger> {}

function DrawerTrigger({ ...props }: DrawerTriggerProps) {
  return <DialogPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

const drawerContentVariants = tv({
  base: 'fixed top-[calc(--spacing(4)+env(safe-area-inset-top))] right-[calc(--spacing(4)+env(safe-area-inset-right))] bottom-safe-4 z-overlay flex w-(--drawer-width) flex-col overflow-hidden rounded-xl bg-surface text-fg shadow-panel ease-out-quint focus-visible:shadow-panel data-[state=closed]:animate-out data-[state=closed]:duration-md data-[state=closed]:slide-out-to-right-[calc(100%+(--spacing(6)))] data-[state=open]:animate-in data-[state=open]:duration-lg data-[state=open]:slide-in-from-right-[calc(100%+(--spacing(6)))] motion-reduce:data-[state=closed]:fade-out-0 motion-reduce:data-[state=open]:fade-in-0 max-sm:top-[calc(--spacing(2)+env(safe-area-inset-top))] max-sm:right-[calc(--spacing(2)+env(safe-area-inset-right))] max-sm:bottom-safe-2 max-sm:left-[calc(--spacing(2)+env(safe-area-inset-left))] max-sm:w-auto',
  variants: {
    variant: {
      overlay: '',
      push: 'drawer-pushed:top-[calc(--spacing(6)+env(safe-area-inset-top))] drawer-pushed:right-[calc(--spacing(6)+env(safe-area-inset-right))] drawer-pushed:bottom-safe-6 drawer-pushed:shadow-none drawer-pushed:focus-visible:shadow-none',
    },
  },
});

interface DrawerContentProps extends React.ComponentProps<typeof DialogPrimitive.Content> {}

function DrawerContent({
  className,
  onInteractOutside,
  onOpenAutoFocus,
  ...props
}: DrawerContentProps) {
  const variant = React.use(DrawerVariantContext);
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Content
        data-slot="drawer-content"
        aria-describedby={undefined}
        onInteractOutside={event => {
          onInteractOutside?.(event);
          event.preventDefault();
        }}
        onOpenAutoFocus={event => {
          onOpenAutoFocus?.(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
        }}
        className={drawerContentVariants({ variant, className })}
        {...props}
      />
    </DialogPrimitive.Portal>
  );
}

interface DrawerHeaderProps extends React.ComponentProps<'div'> {}

function DrawerHeader({ className, ...props }: DrawerHeaderProps) {
  return (
    <div
      data-slot="drawer-header"
      className={cn('flex shrink-0 items-center gap-2 py-3 pr-3 pl-4', className)}
      {...props}
    />
  );
}

interface DrawerTitleProps extends React.ComponentProps<typeof DialogPrimitive.Title> {}

function DrawerTitle({ className, ...props }: DrawerTitleProps) {
  return (
    <DialogPrimitive.Title
      data-slot="drawer-title"
      className={cn('truncate text-title-md text-fg', className)}
      {...props}
    />
  );
}

interface DrawerCloseProps {
  label?: string;
}

function DrawerClose({ label = 'Close' }: DrawerCloseProps) {
  const isPush = isMatching('push', React.use(DrawerVariantContext));
  return (
    <DialogPrimitive.Close asChild>
      <Button variant="soft" size="icon-medium" tapArea="around" aria-label={label}>
        <span className={cn('contents', isPush && 'drawer-pushed:hidden')}>
          <Icon icon={X} size="sm" />
        </span>
        {isPush && (
          <span className="hidden drawer-pushed:contents">
            <Icon icon={PanelRightClose} size="sm" />
          </span>
        )}
      </Button>
    </DialogPrimitive.Close>
  );
}

interface DrawerBodyProps extends React.ComponentProps<'div'> {}

function DrawerBody({ className, ...props }: DrawerBodyProps) {
  return (
    <div
      data-slot="drawer-body"
      className={cn('relative min-h-0 flex-1 overflow-y-auto overscroll-contain', className)}
      {...props}
    />
  );
}

export {
  type DrawerVariant,
  Drawer as Root,
  DrawerTrigger as Trigger,
  DrawerContent as Content,
  DrawerHeader as Header,
  DrawerTitle as Title,
  DrawerClose as Close,
  DrawerBody as Body,
};
