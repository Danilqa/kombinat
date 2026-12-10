import type { ComponentProps } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { VariantProps } from 'tailwind-variants';
import { Icon } from '../icon';
import { tv } from '../utils';

const calloutVariants = tv({
  slots: {
    root: 'rounded-xl border bg-surface p-4 sm:p-5',
    title: 'flex items-start gap-2 text-body font-medium text-fg',
    icon: 'shrink-0',
    description: 'mt-1 text-body-sm text-fg-muted sm:pl-6',
  },
  variants: {
    tone: {
      neutral: { root: 'border-line' },
      info: { root: 'border-info/30' },
      warning: { root: 'border-warning/30' },
    },
  },
  defaultVariants: { tone: 'neutral' },
});

const { title, icon: iconSlot, description } = calloutVariants();

interface CalloutProps extends ComponentProps<'section'>, VariantProps<typeof calloutVariants> {}

function Callout({ tone = 'neutral', className, ...props }: CalloutProps) {
  return (
    <section
      data-slot="callout"
      className={calloutVariants({ tone }).root({ className })}
      {...props}
    />
  );
}

type CalloutIconTone = 'muted' | 'info' | 'warning';

interface CalloutTitleProps extends ComponentProps<'h2'> {
  icon: LucideIcon;
  iconTone: CalloutIconTone;
}

function CalloutTitle({ icon, iconTone, className, children, ...props }: CalloutTitleProps) {
  return (
    <h2 data-slot="callout-title" className={title({ className })} {...props}>
      <Icon icon={icon} size="md" tone={iconTone} isLineAligned className={iconSlot()} />
      {children}
    </h2>
  );
}

interface CalloutDescriptionProps extends ComponentProps<'p'> {}

function CalloutDescription({ className, ...props }: CalloutDescriptionProps) {
  return <p data-slot="callout-description" className={description({ className })} {...props} />;
}

export { Callout as Root, CalloutTitle as Title, CalloutDescription as Description };
