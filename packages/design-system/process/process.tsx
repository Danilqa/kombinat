import type { ComponentProps, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Slot } from 'radix-ui';
import { Icon } from '../icon';
import { tv } from '../utils';

const processVariants = tv({
  slots: {
    root: 'rounded-2xl border border-line-faint bg-surface p-3 sm:p-6',
    label: 'px-2 pb-2.5 text-body-sm font-medium text-fg-secondary',
    connector: 'relative flex items-end',
    line: 'absolute inset-y-0 left-1/2 w-px -translate-x-1/2',
    steps: 'flex flex-col',
    card: 'divide-y divide-line-faint rounded-xl border border-line-faint bg-raised',
    row: 'grid grid-cols-[--spacing(5)_minmax(0,1fr)] gap-x-3 px-4 py-3',
    marker:
      'flex h-lh items-center justify-center text-body font-medium text-fg-muted tabular-nums',
    number: 'translate-y-[0.09em]',
    content: 'grid min-w-0 grid-cols-fill-fit gap-x-3',
    title: 'col-start-1 row-start-1 h-lh truncate text-body font-medium text-fg',
    aside:
      'col-start-2 row-start-1 flex h-lh items-center justify-end gap-2 text-body max-sm:col-span-2 max-sm:col-start-1 max-sm:row-start-3 max-sm:mt-1.5 max-sm:justify-start',
    description:
      'col-span-2 row-start-2 mt-0.5 line-clamp-2 text-body-sm wrap-break-word text-fg-muted',
    action:
      'col-start-2 row-span-2 row-start-1 flex items-center self-center max-sm:col-span-2 max-sm:col-start-1 max-sm:row-span-1 max-sm:row-start-3 max-sm:mt-2',
    body: 'px-4 py-3 sm:pl-12',
  },
  variants: {
    variant: {
      solid: { connector: 'h-3', line: 'bg-line-strong' },
      dotted: {
        connector: 'h-14',
        line: 'bg-[repeating-linear-gradient(to_bottom,var(--line-strong)_0_2px,transparent_2px_6px)]',
      },
    },
    isLink: {
      true: {
        row: 'transition-colors first:rounded-t-xl-inner last:rounded-b-xl-inner hover:bg-hover focus-visible:bg-hover',
      },
      false: {},
    },
    hasAction: {
      true: { description: 'sm:col-span-1' },
      false: {},
    },
    isDimmed: {
      true: { marker: 'text-fg-faint', title: 'font-normal text-fg-muted' },
      false: {},
    },
  },
  defaultVariants: { variant: 'solid', isLink: false, hasAction: false, isDimmed: false },
});

const slots = processVariants();

function checkHasNode(node: ReactNode): boolean {
  return node !== undefined && node !== null && node !== false;
}

interface ProcessProps extends ComponentProps<'div'> {}

function Process({ className, ...props }: ProcessProps) {
  return <div data-slot="process" className={slots.root({ className })} {...props} />;
}

interface ProcessLabelProps extends ComponentProps<'h3'> {}

function ProcessLabel({ className, ...props }: ProcessLabelProps) {
  return <h3 data-slot="process-label" className={slots.label({ className })} {...props} />;
}

type ProcessConnectorVariant = 'solid' | 'dotted';

interface ProcessConnectorProps {
  variant?: ProcessConnectorVariant;
  label?: ReactNode;
  className?: string;
}

function ProcessConnector({ variant = 'solid', label, className }: ProcessConnectorProps) {
  const { connector, line } = processVariants({ variant });
  return (
    <div
      data-slot="process-connector"
      aria-hidden={label === undefined || undefined}
      className={connector({ className })}
    >
      <span aria-hidden="true" className={line()} />
      {label}
    </div>
  );
}

interface ProcessRowContentProps {
  marker: ReactNode;
  title: ReactNode;
  description: ReactNode;
  aside: ReactNode;
  action?: ReactNode;
  isDimmed?: boolean;
}

function ProcessRowContent({
  marker,
  title,
  description,
  aside,
  action,
  isDimmed = false,
}: ProcessRowContentProps) {
  const hasAction = checkHasNode(action);
  const {
    marker: markerSlot,
    title: titleSlot,
    description: descriptionSlot,
  } = processVariants({ hasAction, isDimmed });
  return (
    <>
      <span className={markerSlot()}>{marker}</span>
      <span className={slots.content()}>
        <span className={titleSlot()}>{title}</span>
        {checkHasNode(description) && <span className={descriptionSlot()}>{description}</span>}
        {checkHasNode(aside) && <span className={slots.aside()}>{aside}</span>}
        {hasAction && <span className={slots.action()}>{action}</span>}
      </span>
    </>
  );
}

interface ProcessTriggerProps extends Omit<ComponentProps<'div'>, 'title' | 'children'> {
  icon: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}

function ProcessTrigger({
  icon,
  title,
  description,
  action,
  className,
  ...props
}: ProcessTriggerProps) {
  return (
    <div data-slot="process-trigger" className={slots.card({ className })} {...props}>
      <div className={slots.row()}>
        <ProcessRowContent
          marker={<Icon icon={icon} size="md" tone="secondary" />}
          title={title}
          description={description}
          aside={undefined}
          action={action}
        />
      </div>
    </div>
  );
}

interface ProcessStepsProps extends ComponentProps<'ol'> {}

function ProcessSteps({ className, ...props }: ProcessStepsProps) {
  return <ol data-slot="process-steps" className={slots.steps({ className })} {...props} />;
}

interface ProcessStepProps extends ComponentProps<'li'> {}

function ProcessStep({ className, children, ...props }: ProcessStepProps) {
  return (
    <li data-slot="process-step" className="group/step" {...props}>
      <ProcessConnector className="group-first/step:hidden" />
      <div className={slots.card({ className })}>{children}</div>
    </li>
  );
}

interface ProcessStepRowProps extends Omit<ComponentProps<'div'>, 'title'> {
  number?: number | undefined;
  title: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
  asChild?: boolean;
  isDimmed?: boolean;
}

function ProcessStepRow({
  number,
  title,
  description,
  aside,
  asChild = false,
  isDimmed = false,
  className,
  children,
  ...props
}: ProcessStepRowProps) {
  const Comp = asChild ? Slot.Root : 'div';
  return (
    <Comp
      data-slot="process-step-row"
      className={processVariants({ isLink: asChild }).row({ className })}
      {...props}
    >
      <ProcessRowContent
        marker={
          number === undefined ? null : (
            <span aria-hidden="true" className={slots.number()}>
              {number}
            </span>
          )
        }
        title={title}
        description={description}
        aside={aside}
        isDimmed={isDimmed}
      />
      {asChild && <Slot.Slottable>{children}</Slot.Slottable>}
    </Comp>
  );
}

interface ProcessStepBodyProps extends ComponentProps<'div'> {}

function ProcessStepBody({ className, ...props }: ProcessStepBodyProps) {
  return <div data-slot="process-step-body" className={slots.body({ className })} {...props} />;
}

export {
  Process as Root,
  ProcessLabel as Label,
  ProcessConnector as Connector,
  ProcessTrigger as Trigger,
  ProcessSteps as Steps,
  ProcessStep as Step,
  ProcessStepRow as StepRow,
  ProcessStepBody as StepBody,
};
