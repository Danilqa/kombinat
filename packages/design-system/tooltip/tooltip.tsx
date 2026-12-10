import * as React from 'react';
import { tv } from '../utils';
import { Tooltip as TooltipPrimitive } from 'radix-ui';

interface TooltipProviderProps extends React.ComponentProps<typeof TooltipPrimitive.Provider> {}

function TooltipProvider({ delayDuration = 0, ...props }: TooltipProviderProps) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      {...props}
    />
  );
}

interface TooltipProps extends React.ComponentProps<typeof TooltipPrimitive.Root> {}

function Tooltip({ ...props }: TooltipProps) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

interface TooltipTriggerProps extends React.ComponentProps<typeof TooltipPrimitive.Trigger> {}

function TooltipTrigger({ ...props }: TooltipTriggerProps) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

type TooltipTone = 'default' | 'negative';

const tooltipContentVariants = tv({
  base: 'z-overlay w-fit origin-(--radix-tooltip-content-transform-origin) animate-in rounded-lg border border-line bg-raised px-2.5 py-1.5 text-body-sm text-balance text-fg shadow-popover ease-out-quint fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:duration-xs data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=instant-open]:animate-none',
  variants: {
    tone: {
      default: '',
      negative: 'text-negative',
    },
    isMono: {
      true: 'font-mono',
      false: '',
    },
  },
});

interface TooltipContentProps extends React.ComponentProps<typeof TooltipPrimitive.Content> {
  tone?: TooltipTone;
  isMono?: boolean;
}

function TooltipContent({
  className,
  sideOffset = 0,
  tone = 'default',
  isMono = false,
  children,
  ...props
}: TooltipContentProps) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={tooltipContentVariants({ tone, isMono, className })}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow className="z-overlay size-2.5 translate-y-[calc(-50%-2px)] rotate-45 rounded-xs bg-raised fill-raised" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export {
  Tooltip as Root,
  TooltipTrigger as Trigger,
  TooltipContent as Content,
  TooltipProvider as Provider,
};
