import type { ComponentProps } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Icon } from '../icon';
import { cn } from '../utils';

const calloutVariants = cva('rounded-xl border bg-surface p-4 sm:p-5', {
  variants: {
    tone: {
      neutral: 'border-line',
      info: 'border-info/30',
      warning: 'border-warning/30',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

interface CalloutProps extends ComponentProps<'section'>, VariantProps<typeof calloutVariants> {}

function Callout({ tone = 'neutral', className, ...props }: CalloutProps) {
  return (
    <section data-slot="callout" className={cn(calloutVariants({ tone }), className)} {...props} />
  );
}

type CalloutIconTone = 'muted' | 'info' | 'warning';

interface CalloutTitleProps extends ComponentProps<'h2'> {
  icon: LucideIcon;
  iconTone: CalloutIconTone;
}

function CalloutTitle({ icon, iconTone, className, children, ...props }: CalloutTitleProps) {
  return (
    <h2
      data-slot="callout-title"
      className={cn('flex items-start gap-2 text-body font-medium text-fg', className)}
      {...props}
    >
      <Icon icon={icon} size="md" tone={iconTone} isLineAligned className="shrink-0" />
      {children}
    </h2>
  );
}

interface CalloutDescriptionProps extends ComponentProps<'p'> {}

function CalloutDescription({ className, ...props }: CalloutDescriptionProps) {
  return (
    <p
      data-slot="callout-description"
      className={cn('mt-1 text-body-sm text-fg-muted sm:pl-6', className)}
      {...props}
    />
  );
}

export { Callout as Root, CalloutTitle as Title, CalloutDescription as Description };
