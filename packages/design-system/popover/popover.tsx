import * as React from 'react';
import { tv } from '../utils';
import { Popover as PopoverPrimitive } from 'radix-ui';

interface PopoverProps extends React.ComponentProps<typeof PopoverPrimitive.Root> {}

function Popover({ ...props }: PopoverProps) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

interface PopoverTriggerProps extends React.ComponentProps<typeof PopoverPrimitive.Trigger> {}

function PopoverTrigger({ ...props }: PopoverTriggerProps) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

interface PopoverAnchorProps extends React.ComponentProps<typeof PopoverPrimitive.Anchor> {}

function PopoverAnchor({ ...props }: PopoverAnchorProps) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

const popoverContentVariants = tv({
  base: 'z-overlay w-max max-w-80 origin-(--radix-popover-content-transform-origin) rounded-lg border border-line bg-raised px-3 py-2.5 text-body-sm text-fg shadow-popover ease-out-quint data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:duration-xs data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
  variants: {
    isFlush: {
      true: 'p-0',
      false: '',
    },
    isScrollable: {
      true: 'max-h-(--radix-popover-content-available-height) overflow-y-auto',
      false: '',
    },
  },
});

interface PopoverContentProps extends React.ComponentProps<typeof PopoverPrimitive.Content> {
  isFlush?: boolean;
  isScrollable?: boolean;
}

function PopoverContent({
  className,
  align = 'center',
  sideOffset = 6,
  isFlush = false,
  isScrollable = false,
  ...props
}: PopoverContentProps) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        align={align}
        sideOffset={sideOffset}
        className={popoverContentVariants({ isFlush, isScrollable, className })}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}

export {
  Popover as Root,
  PopoverTrigger as Trigger,
  PopoverAnchor as Anchor,
  PopoverContent as Content,
};
