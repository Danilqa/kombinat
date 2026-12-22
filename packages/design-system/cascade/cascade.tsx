import { createContext, use, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Slot } from 'radix-ui';
import { isMatching, match } from 'ts-pattern';
import { Icon, type IconTone } from '../icon';
import { tv } from '../utils';

export type CascadeVariant = 'compact' | 'wide' | 'touch';

export type CascadeTone =
  'positive' | 'negative' | 'warning' | 'info' | 'neutral' | 'outlined' | 'dashed';

export type CascadeLines = readonly [from: number, to: number];

interface CascadeIndent {
  step: number;
  deepest: number;
}

const INDENTS: Record<CascadeVariant, CascadeIndent> = {
  compact: { step: 6, deepest: 3 },
  wide: { step: 8, deepest: 8 },
  touch: { step: 10, deepest: 6 },
};

const GUTTER_COLUMNS = 1;

const CascadeVariantContext = createContext<CascadeVariant>('wide');

const cascadeVariants = tv({
  slots: {
    root: 'grid grid-cols-[--spacing(12)_repeat(var(--cascade-days),minmax(0,1fr))] border-b border-line-faint text-fg sm:grid-cols-[--spacing(14)_repeat(var(--cascade-days),minmax(0,1fr))]',
    day: 'row-span-full border-l border-line-faint',
    hourLine:
      'pointer-events-none relative h-0 before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-line-faint',
    hourLabel: 'relative h-0',
    hourText:
      'absolute right-2 -translate-y-1/2 text-caption whitespace-nowrap text-fg-muted tabular-nums',
    now: 'pointer-events-none relative z-marker h-0',
    nowLine: 'absolute inset-x-0 -top-px h-0.5 bg-warning',
    nowDot: 'absolute -top-0.75 left-0 size-2 rounded-full bg-warning',
  },
  variants: {
    isShaded: {
      true: { day: 'bg-hover' },
      false: {},
    },
  },
  defaultVariants: { isShaded: false },
});

const blockVariants = tv({
  base: 'relative mr-px flex min-w-0 flex-col overflow-hidden rounded-sm ring-1 ring-surface',
  variants: {
    tone: {
      positive: 'bg-positive-tint shadow-stripe-positive',
      negative: 'bg-negative-tint shadow-stripe-negative',
      warning: 'bg-warning-tint shadow-stripe-warning',
      info: 'bg-info-tint shadow-stripe-info',
      neutral: 'bg-neutral-tint shadow-stripe-neutral',
      outlined: 'border border-line-strong bg-raised',
      dashed: 'border border-dashed border-line-strong bg-raised',
    },
    isSizer: {
      true: 'pointer-events-none invisible',
      false: 'transition-[filter,border-color] focus-visible:z-sticky',
    },
    isPulsing: {
      true: 'animate-soft-pulse',
      false: '',
    },
  },
  compoundVariants: [
    {
      isSizer: false,
      tone: ['positive', 'negative', 'warning', 'info', 'neutral'],
      class: 'hover:brightness-125 focus-visible:shadow-focus',
    },
    { isSizer: false, tone: ['outlined', 'dashed'], class: 'hover:border-fg-faint' },
  ],
  defaultVariants: { isSizer: false, isPulsing: false },
});

const titleVariants = tv({
  slots: {
    title: 'pr-1.5 pl-2 text-body-sm leading-4 font-medium',
    name: 'min-w-0 wrap-break-word',
    icon: 'mr-1 inline align-top',
    prefix: 'mr-1 font-normal text-fg-muted tabular-nums',
    mark: 'ml-1 inline-block size-1.5 rounded-full bg-surface align-middle shadow-outline-negative',
    note: 'text-caption font-normal text-fg-secondary',
    figures: 'text-caption font-normal whitespace-nowrap text-fg-secondary tabular-nums',
    duration: '',
    time: '',
  },
  variants: {
    variant: {
      compact: { title: 'py-0.5', name: 'block' },
      wide: {
        title: 'flex items-baseline gap-4 py-0.5',
        name: 'flex-1',
        note: 'text-right',
        duration: 'min-w-[10ch] text-right',
        time: 'min-w-[6ch] text-right',
      },
      touch: {
        title: 'grid min-h-11 grid-cols-fill-fit content-start gap-x-2 py-1',
        figures: 'row-span-2 flex flex-col items-end',
        duration: 'text-fg-muted',
        note: 'col-start-1',
      },
    },
  },
});

function getPlacement(
  lines: CascadeLines,
  column: number,
  depth: number,
  variant: CascadeVariant,
): CSSProperties {
  const { step, deepest } = INDENTS[variant];
  return {
    gridRow: `${lines[0]} / ${lines[1]}`,
    gridColumn: column + GUTTER_COLUMNS + 1,
    marginLeft: `${1 + Math.min(depth, deepest) * step}px`,
  };
}

function formatRows(rows: number[]): string {
  return rows.map(height => `minmax(${Math.round(height * 100) / 100}px, auto)`).join(' ');
}

interface CascadeStyle extends CSSProperties {
  '--cascade-days': number;
}

interface CascadeProps extends ComponentProps<'div'> {
  variant: CascadeVariant;
  days: number;
  rows: number[];
}

function Cascade({ variant, days, rows, className, style, children, ...props }: CascadeProps) {
  const cascadeStyle: CascadeStyle = {
    '--cascade-days': days,
    gridTemplateRows: formatRows(rows),
    ...style,
  };
  return (
    <div
      data-slot="cascade"
      className={cascadeVariants().root({ className })}
      style={cascadeStyle}
      {...props}
    >
      <CascadeVariantContext value={variant}>{children}</CascadeVariantContext>
    </div>
  );
}

interface CascadeDayProps {
  column: number;
  isShaded?: boolean;
}

function CascadeDay({ column, isShaded = false }: CascadeDayProps) {
  return (
    <div
      aria-hidden="true"
      className={cascadeVariants({ isShaded }).day()}
      style={{ gridColumn: column + GUTTER_COLUMNS + 1 }}
    />
  );
}

interface CascadeHourProps {
  line: number;
  label: string;
}

function CascadeHour({ line, label }: CascadeHourProps) {
  const { hourLine, hourLabel, hourText } = cascadeVariants();
  return (
    <>
      <div className={hourLabel()} style={{ gridRow: line, gridColumn: 1 }}>
        <span className={hourText()}>{label}</span>
      </div>
      <div
        aria-hidden="true"
        className={hourLine()}
        style={{ gridRow: line, gridColumn: `${GUTTER_COLUMNS + 1} / -1` }}
      />
    </>
  );
}

interface CascadeNowProps {
  line: number;
  column: number;
}

function CascadeNow({ line, column }: CascadeNowProps) {
  const { now, nowLine, nowDot } = cascadeVariants();
  return (
    <div
      aria-hidden="true"
      className={now()}
      style={{ gridRow: line, gridColumn: column + GUTTER_COLUMNS + 1 }}
    >
      <span className={nowLine()}>
        <span className={nowDot()} />
      </span>
    </div>
  );
}

interface CascadeBlockProps extends ComponentProps<'div'> {
  lines: CascadeLines;
  column: number;
  depth: number;
  tone: CascadeTone;
  isPulsing?: boolean;
  asChild?: boolean;
}

function CascadeBlock({
  lines,
  column,
  depth,
  tone,
  isPulsing = false,
  asChild = false,
  className,
  style,
  ...props
}: CascadeBlockProps) {
  const variant = use(CascadeVariantContext);
  const Comp = asChild ? Slot.Root : 'div';
  return (
    <Comp
      data-slot="cascade-block"
      className={blockVariants({ tone, isPulsing, className })}
      style={{ ...getPlacement(lines, column, depth, variant), ...style }}
      {...props}
    />
  );
}

interface CascadeSizerProps {
  lines: CascadeLines;
  column: number;
  depth: number;
  tone: CascadeTone;
  children: ReactNode;
}

// Without it a later run or the next hour line rises into this title, since the block alone only reaches its own end.
function CascadeSizer({ lines, column, depth, tone, children }: CascadeSizerProps) {
  const variant = use(CascadeVariantContext);
  return (
    <div
      aria-hidden="true"
      className={blockVariants({ tone, isSizer: true })}
      style={getPlacement(lines, column, depth, variant)}
    >
      {children}
    </div>
  );
}

export interface CascadeIcon {
  component: LucideIcon;
  tone?: IconTone;
  isSpinning?: boolean;
}

type TitleSlots = ReturnType<typeof titleVariants>;

interface TitleLabelProps {
  slots: TitleSlots;
  name: string;
  prefix: string | null;
  icon: CascadeIcon | null;
  isMarked: boolean;
}

function TitleLabel({ slots, name, prefix, icon, isMarked }: TitleLabelProps) {
  return (
    <span className={slots.name()}>
      {icon && (
        <Icon
          icon={icon.component}
          size="2xs"
          tone={icon.tone ?? 'current'}
          spin={icon.isSpinning ? 'slow' : 'none'}
          isLineAligned
          className={slots.icon()}
        />
      )}
      {prefix && <span className={slots.prefix()}>{prefix}</span>}
      {name}
      {isMarked && <span aria-hidden="true" className={slots.mark()} />}
    </span>
  );
}

interface TitleNoteProps {
  slots: TitleSlots;
  note: string | null;
}

function TitleNote({ slots, note }: TitleNoteProps) {
  return note ? <span className={slots.note()}>{note}</span> : null;
}

interface WideFiguresProps {
  slots: TitleSlots;
  time: string;
  duration: string | null;
}

function WideFigures({ slots, time, duration }: WideFiguresProps) {
  return (
    <>
      <span className={slots.figures({ className: slots.duration() })}>{duration}</span>
      <span className={slots.figures({ className: slots.time() })}>{time}</span>
    </>
  );
}

interface TouchFiguresProps extends WideFiguresProps {}

function TouchFigures({ slots, time, duration }: TouchFiguresProps) {
  return (
    <span className={slots.figures()}>
      <span>{time}</span>
      {duration && <span className={slots.duration()}>{duration}</span>}
    </span>
  );
}

interface CascadeTitleProps {
  name: string;
  time: string;
  prefix?: string;
  duration?: string | null;
  note?: string | null;
  icon?: CascadeIcon | null;
  isMarked?: boolean;
}

function CascadeTitle({
  name,
  time,
  prefix,
  duration = null,
  note = null,
  icon = null,
  isMarked = false,
}: CascadeTitleProps) {
  const variant = use(CascadeVariantContext);
  const slots = titleVariants({ variant });
  const isCompact = isMatching('compact', variant);
  const label = (
    <TitleLabel
      slots={slots}
      name={name}
      prefix={isCompact ? (prefix ?? null) : null}
      icon={icon}
      isMarked={isMarked}
    />
  );
  return match(variant)
    .with('compact', () => <span className={slots.title()}>{label}</span>)
    .with('wide', () => (
      <span className={slots.title()}>
        {label}
        <TitleNote slots={slots} note={note} />
        <WideFigures slots={slots} time={time} duration={duration} />
      </span>
    ))
    .with('touch', () => (
      <span className={slots.title()}>
        {label}
        <TouchFigures slots={slots} time={time} duration={duration} />
        <TitleNote slots={slots} note={note} />
      </span>
    ))
    .exhaustive();
}

export {
  Cascade as Root,
  CascadeBlock as Block,
  CascadeDay as Day,
  CascadeHour as Hour,
  CascadeNow as Now,
  CascadeSizer as Sizer,
  CascadeTitle as Title,
};
