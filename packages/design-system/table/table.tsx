import * as React from 'react';
import { TableVirtuoso } from 'react-virtuoso';
import type {
  ContextProp,
  FillerRowProps,
  ItemProps,
  ListRange,
  TableProps as VirtuosoTableProps,
} from 'react-virtuoso';
import type { VariantProps } from 'tailwind-variants';
import { cn, tv } from '../utils';

const TABLE_CLASS_NAME =
  'w-full caption-bottom border-separate border-spacing-0 text-body tabular-nums';
const VIRTUAL_TABLE_OVERSCAN_PX = 600;
const VIRTUAL_TABLE_ROW_HEIGHT_PX = 44;
// The header on a phone, the shorter of its two heights.
const VIRTUAL_TABLE_HEADER_MIN_PX = 36;
// Enough rows to fill a tall screen on the first paint, before the table measures the window.
const VIRTUAL_TABLE_INITIAL_ROWS = 30;
const VIRTUAL_TABLE_FIRST_INDEX = 1_000_000_000;

interface TableProps extends React.ComponentProps<'table'> {}

function useStickyHeaderCopy(
  containerRef: React.RefObject<HTMLDivElement | null>,
  stickyRef: React.RefObject<HTMLDivElement | null>,
  copyScrollerRef: React.RefObject<HTMLDivElement | null>,
  scrollerRef: React.RefObject<HTMLDivElement | null>,
  onStuckChange: ((isStuck: boolean) => void) | undefined,
) {
  React.useLayoutEffect(() => {
    const container = containerRef.current;
    const sticky = stickyRef.current;
    const copyScroller = copyScrollerRef.current;
    const scroller = scrollerRef.current;
    const table = scroller?.querySelector('table');
    const copy = copyScroller?.querySelector('table');
    if (!container || !sticky || !copyScroller || !scroller || !table || !copy) return;
    const observedHeads = new WeakSet<HTMLTableCellElement>();
    // Reads every size before it writes one, so a resize forces no reflow.
    const syncSize = () => {
      const heads = [...table.querySelectorAll<HTMLTableCellElement>('thead th')];
      const copyHeads = copy.querySelectorAll<HTMLTableCellElement>('thead th');
      const headerHeight = table.tHead?.offsetHeight ?? 0;
      const tableWidth = table.getBoundingClientRect().width;
      const widths = heads.map(head => head.getBoundingClientRect().width);
      for (const head of heads) {
        if (observedHeads.has(head)) continue;
        observedHeads.add(head);
        observer.observe(head);
      }
      container.style.setProperty('--table-header-height', `${headerHeight}px`);
      copy.style.width = `${tableWidth}px`;
      copyHeads.forEach((head, index) => {
        head.style.width = `${widths[index] ?? 0}px`;
      });
    };
    const syncScroll = () => {
      copyScroller.scrollLeft = scroller.scrollLeft;
    };
    const syncStuck = () => {
      const isStuck =
        sticky.getBoundingClientRect().top - container.getBoundingClientRect().top > 0;
      if (isStuck === sticky.hasAttribute('data-stuck')) return;
      sticky.toggleAttribute('data-stuck', isStuck);
      onStuckChange?.(isStuck);
    };
    const observer = new ResizeObserver(syncSize);
    observer.observe(table);
    syncSize();
    syncScroll();
    syncStuck();
    scroller.addEventListener('scroll', syncScroll, { passive: true });
    // Before the listeners that write, such as the virtual table's, so the read finds layout done.
    window.addEventListener('scroll', syncStuck, { passive: true, capture: true });
    window.addEventListener('resize', syncStuck, { passive: true });
    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', syncScroll);
      window.removeEventListener('scroll', syncStuck, { capture: true });
      window.removeEventListener('resize', syncStuck);
    };
  }, [containerRef, stickyRef, copyScrollerRef, scrollerRef, onStuckChange]);
}

// The outline of a hovered row is drawn by its first cell, as wide as the table.
function useTableWidth(
  containerRef: React.RefObject<HTMLDivElement | null>,
  scrollerRef: React.RefObject<HTMLDivElement | null>,
) {
  React.useLayoutEffect(() => {
    const container = containerRef.current;
    const table = scrollerRef.current?.querySelector('table');
    if (!container || !table) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry?.borderBoxSize[0]?.inlineSize ?? 0;
      container.style.setProperty('--table-width', `${width}px`);
    });
    observer.observe(table, { box: 'border-box' });
    return () => observer.disconnect();
  }, [containerRef, scrollerRef]);
}

interface TableFrameProps {
  header: React.ReactNode;
  tableClassName: string;
  containerRef?: React.RefObject<HTMLDivElement | null>;
  onStuckChange?: (isStuck: boolean) => void;
  children: React.ReactNode;
}

// A header can't stick from inside a sideways-scrolling box, so a hidden copy sticks above it.
function TableFrame({
  header,
  tableClassName,
  containerRef: givenContainerRef,
  onStuckChange,
  children,
}: TableFrameProps) {
  const ownContainerRef = React.useRef<HTMLDivElement>(null);
  const containerRef = givenContainerRef ?? ownContainerRef;
  const stickyRef = React.useRef<HTMLDivElement>(null);
  const copyScrollerRef = React.useRef<HTMLDivElement>(null);
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  useStickyHeaderCopy(containerRef, stickyRef, copyScrollerRef, scrollerRef, onStuckChange);
  useTableWidth(containerRef, scrollerRef);
  return (
    <div ref={containerRef} data-slot="table-container" className="w-full">
      {header && (
        <div
          ref={stickyRef}
          aria-hidden="true"
          inert
          className="group/sticky sticky top-below-headers z-raised -mx-px -mt-px h-[calc(var(--table-header-height,36px)+1px)] bg-page"
        >
          <div
            ref={copyScrollerRef}
            className="relative h-full overflow-hidden rounded-t-xl border-x border-t border-line bg-surface after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-line after:opacity-0 group-data-stuck/sticky:after:opacity-100"
          >
            <table className={cn(tableClassName, 'table-fixed')}>{header}</table>
          </div>
        </div>
      )}
      <div
        ref={scrollerRef}
        className={cn(
          'relative overflow-x-auto rounded-xl-inner',
          header && '-mt-(--table-header-height,36px)',
        )}
      >
        {children}
      </div>
    </div>
  );
}

function Table({ className, children, ...props }: TableProps) {
  const header = React.Children.toArray(children).find(
    child => React.isValidElement(child) && child.type === TableHeader,
  );
  const tableClassName = cn(TABLE_CLASS_NAME, className);
  return (
    <TableFrame header={header} tableClassName={tableClassName}>
      <table data-slot="table" className={tableClassName} {...props}>
        {children}
      </table>
    </TableFrame>
  );
}

interface VirtualTableContext {
  tableClassName: string;
  rowCount: number;
  getRowProps: (index: number) => TableRowProps | undefined;
}

interface VirtualTableElementProps extends VirtuosoTableProps, ContextProp<VirtualTableContext> {}

function VirtualTableElement({ context, ...props }: VirtualTableElementProps) {
  return (
    <table
      data-slot="table"
      aria-rowcount={context.rowCount + 1}
      className={context.tableClassName}
      {...props}
    />
  );
}

interface VirtualTableHeaderProps extends Pick<TableHeaderProps, 'ref' | 'style' | 'children'> {}

function VirtualTableHeader({ ref, style, children }: VirtualTableHeaderProps) {
  return (
    <TableHeader ref={ref} style={style}>
      {children}
    </TableHeader>
  );
}

interface VirtualTableBodyProps extends Pick<TableBodyProps, 'ref' | 'style' | 'children'> {}

function VirtualTableBody({ ref, style, children }: VirtualTableBodyProps) {
  return (
    <TableBody ref={ref} style={style}>
      {children}
    </TableBody>
  );
}

interface VirtualTableRowProps
  extends Omit<ItemProps<unknown>, 'item'>, ContextProp<VirtualTableContext> {}

// Virtuoso also passes item and context, which must not reach the DOM.
function VirtualTableRow({
  context,
  style,
  children,
  'data-index': index,
  'data-item-index': itemIndex,
  'data-known-size': knownSize,
}: VirtualTableRowProps) {
  return (
    <TableRow
      data-index={index}
      data-item-index={itemIndex}
      data-known-size={knownSize}
      aria-rowindex={index + 2}
      style={style}
      {...context.getRowProps(index)}
    >
      {children}
    </TableRow>
  );
}

interface VirtualTableFillerProps extends FillerRowProps {}

function VirtualTableFiller({ height }: VirtualTableFillerProps) {
  return (
    <tr aria-hidden="true">
      <td style={{ height, padding: 0, border: 0 }} />
    </tr>
  );
}

const VIRTUAL_TABLE_COMPONENTS = {
  Table: VirtualTableElement,
  TableHead: VirtualTableHeader,
  TableBody: VirtualTableBody,
  TableRow: VirtualTableRow,
  FillerRow: VirtualTableFiller,
};

// How many rows `after` adds above the rows of `before`, or minus how many it drops from above
// them, when the rest keep their order. Any other change is a new list and adds none.
function getRowsAddedAbove<Item>(
  before: Item[],
  after: Item[],
  computeItemKey: (item: Item) => React.Key,
): number {
  const beforeKeys = before.map(item => computeItemKey(item));
  const afterKeys = after.map(item => computeItemKey(item));
  const findShift = (from: React.Key[], to: React.Key[]) => {
    const shift = to.findIndex(key => key === from[0]);
    const isSameOrder = to.slice(shift).every((key, index) => key === (from[index] ?? key));
    return shift > 0 && isSameOrder ? shift : 0;
  };
  return findShift(beforeKeys, afterKeys) || -findShift(afterKeys, beforeKeys);
}

interface VirtualList<Item> {
  data: Item[];
  listKey: React.Key | undefined;
  firstItemIndex: number;
}

interface VirtualTableProps<Item> {
  className?: string;
  data: Item[];
  // Another key is another list, such as other filters, whose rows are never read as added above.
  listKey?: React.Key;
  totalCount: number;
  header: React.ReactNode;
  computeItemKey: (item: Item) => React.Key;
  renderCells: (item: Item) => React.ReactNode;
  getRowProps: (item: Item) => TableRowProps;
  onEndReached: () => void;
}

function VirtualTable<Item>({
  className,
  data,
  listKey,
  totalCount,
  header,
  computeItemKey,
  renderCells,
  getRowProps,
  onEndReached,
}: VirtualTableProps<Item>) {
  // Until its rows are measured, the table takes the height they will have: the browser can
  // restore the scroll on back navigation, and a new list has its height in its first commit.
  const [isMeasured, setIsMeasured] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [isScrolledIntoList, setIsScrolledIntoList] = React.useState(false);
  const [list, setList] = React.useState<VirtualList<Item>>({
    data,
    listKey,
    firstItemIndex: VIRTUAL_TABLE_FIRST_INDEX,
  });
  // Rows added above the view keep the rows in view still. With the top of the table in view,
  // the rows below make room instead, so the page does not scroll.
  if (list.data !== data || list.listKey !== listKey) {
    const isNewList = list.listKey !== listKey;
    const canKeepRowsStill = !isNewList && isScrolledIntoList;
    const added = canKeepRowsStill ? getRowsAddedAbove(list.data, data, computeItemKey) : 0;
    setList({ data, listKey, firstItemIndex: list.firstItemIndex - added });
    if (isNewList) setIsMeasured(false);
  }
  // A new list reports its end at the scroll of the old one, before the page moves to its start,
  // so an end counts only when the table's bottom is still in reach a frame later. More rows would
  // push keyboard focus below the table, such as on a footer link, out of view, so they wait.
  const handleRangeChange = ({ endIndex }: ListRange) => {
    if (endIndex < list.firstItemIndex + data.length - 1) return;
    requestAnimationFrame(() => {
      const container = containerRef.current;
      const focused = document.activeElement;
      if (!container) return;
      const isFocusBelow =
        focused !== null &&
        focused.matches(':focus-visible') &&
        !container.contains(focused) &&
        (container.compareDocumentPosition(focused) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
      const reach = window.innerHeight + VIRTUAL_TABLE_OVERSCAN_PX + VIRTUAL_TABLE_ROW_HEIGHT_PX;
      if (container.getBoundingClientRect().bottom <= reach && !isFocusBelow) onEndReached();
    });
  };
  const unmeasuredHeight = `calc(${data.length * VIRTUAL_TABLE_ROW_HEIGHT_PX}px + var(--table-header-height, 36px))`;
  // Rows mount and unmount while scrolling, so widths come from the header.
  const tableClassName = cn(TABLE_CLASS_NAME, 'table-fixed', className);
  const context: VirtualTableContext = {
    tableClassName,
    rowCount: totalCount,
    getRowProps: index => {
      const item = data[index];
      return item === undefined ? undefined : getRowProps(item);
    },
  };
  return (
    <TableFrame
      header={<TableHeader>{header}</TableHeader>}
      tableClassName={tableClassName}
      containerRef={containerRef}
      onStuckChange={setIsScrolledIntoList}
    >
      <TableVirtuoso<Item, VirtualTableContext>
        useWindowScroll
        data={data}
        firstItemIndex={list.firstItemIndex}
        context={context}
        components={VIRTUAL_TABLE_COMPONENTS}
        increaseViewportBy={VIRTUAL_TABLE_OVERSCAN_PX}
        defaultItemHeight={VIRTUAL_TABLE_ROW_HEIGHT_PX}
        initialItemCount={Math.min(data.length, VIRTUAL_TABLE_INITIAL_ROWS)}
        style={
          isMeasured ? undefined : { minHeight: unmeasuredHeight, maxHeight: unmeasuredHeight }
        }
        totalListHeightChanged={height => {
          // The first rows come before the rest are measured, and the header after them.
          const rowsAndHeader =
            data.length * VIRTUAL_TABLE_ROW_HEIGHT_PX + VIRTUAL_TABLE_HEADER_MIN_PX;
          if (height >= rowsAndHeader) setIsMeasured(true);
        }}
        rangeChanged={handleRangeChange}
        computeItemKey={(_, item) => computeItemKey(item)}
        fixedHeaderContent={() => header}
        itemContent={(_, item) => renderCells(item)}
      />
    </TableFrame>
  );
}

interface TableHeaderProps extends React.ComponentProps<'thead'> {}

function TableHeader({ className, ...props }: TableHeaderProps) {
  return <thead data-slot="table-header" className={className} {...props} />;
}

interface TableBodyProps extends React.ComponentProps<'tbody'> {}

function TableBody({ className, ...props }: TableBodyProps) {
  return (
    <tbody
      data-slot="table-body"
      className={cn('[&_tr:last-child>td]:border-b-0', className)}
      {...props}
    />
  );
}

interface TableFooterProps extends React.ComponentProps<'tfoot'> {}

function TableFooter({ className, ...props }: TableFooterProps) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn('border-t border-line font-medium [&>tr]:last:border-b-0', className)}
      {...props}
    />
  );
}

interface TableRowProps extends React.ComponentProps<'tr'> {}

function TableRow({ className, ...props }: TableRowProps) {
  return (
    <tr
      data-slot="table-row"
      className={tableRowVariants({ isClickable: props.onClick !== undefined, className })}
      {...props}
    />
  );
}

type TableAlign = 'start' | 'end';

const tableRowVariants = tv({
  // The row, not each cell, holds the rules of its hover and open menu, so a cell matches fewer.
  // Relative, so Chrome's scroll anchoring holds on to a row: with no positioned box in the rows it
  // takes the whole table, and a list that changes under it pulls back the scroll a filter set.
  base: 'group group/row relative data-[state=selected]:bg-overlay hover:[&>td]:border-b-transparent has-aria-expanded:[&>td]:border-b-transparent above-hovered-row:[&>td]:border-b-transparent hover:[&>td:first-child]:before:opacity-100 has-aria-expanded:[&>td:first-child]:before:opacity-100',
  variants: {
    isClickable: {
      true: 'cursor-pointer',
      false: '',
    },
  },
});

const tableHeadVariants = tv({
  base: 'h-9 px-2 text-left align-middle text-body-sm font-normal whitespace-nowrap text-fg-muted first:pl-4 last:pr-4 sm:h-11 sm:first:pl-6 sm:last:pr-6',
  variants: {
    align: {
      start: '',
      end: 'text-right',
    },
    hasWidth: {
      true: 'w-(--column-width)',
      false: '',
    },
    hasPhoneWidth: {
      true: 'max-sm:w-(--column-phone-width)',
      false: '',
    },
  },
});

type ColumnWidth = `${number}%`;

interface ColumnStyle extends React.CSSProperties {
  '--column-width'?: ColumnWidth | undefined;
  '--column-phone-width'?: ColumnWidth | undefined;
}

interface TableHeadProps extends Omit<React.ComponentProps<'th'>, 'align'> {
  align?: TableAlign;
  width?: ColumnWidth;
  phoneWidth?: ColumnWidth;
  count?: number | undefined;
}

function TableHead({
  className,
  style,
  align = 'start',
  width,
  phoneWidth,
  count,
  children,
  ...props
}: TableHeadProps) {
  const columnStyle: ColumnStyle = {
    ...style,
    '--column-width': width,
    '--column-phone-width': phoneWidth,
  };
  return (
    <th
      data-slot="table-head"
      scope="col"
      className={tableHeadVariants({
        align,
        hasWidth: width !== undefined,
        hasPhoneWidth: phoneWidth !== undefined,
        className,
      })}
      style={columnStyle}
      {...props}
    >
      {count === undefined ? (
        children
      ) : (
        <span className="inline-flex items-center gap-1.5">
          {children}{' '}
          <span className="inline-flex h-4 items-center rounded-full bg-neutral-soft px-1.5 text-caption text-fg-secondary">
            {count}
          </span>
        </span>
      )}
    </th>
  );
}

const tableCellVariants = tv({
  // The outline is a ::before of the row's first cell, as wide as the table, that keeps its corners
  // and only fades, so it leaves as round as it came.
  base: 'h-11 border-b border-line-faint p-2 align-middle text-body whitespace-nowrap transition-[border-color,color] duration-sm first:relative first:pl-4 first:before:pointer-events-none first:before:absolute first:before:inset-y-0 first:before:left-0 first:before:w-(--table-width) first:before:rounded-lg first:before:opacity-0 first:before:shadow-row first:before:transition-opacity first:before:duration-sm last:pr-4 sm:first:pl-6 sm:last:pr-6',
  variants: {
    align: {
      start: '',
      end: 'text-right',
    },
    tone: {
      default: 'text-fg',
      secondary: 'text-fg-secondary group-hover/row:text-fg group-has-aria-expanded/row:text-fg',
      negative: 'text-negative',
    },
  },
  defaultVariants: { align: 'start', tone: 'default' },
});

interface TableCellProps
  extends Omit<React.ComponentProps<'td'>, 'align'>, VariantProps<typeof tableCellVariants> {}

function TableCell({ className, align = 'start', tone = 'default', ...props }: TableCellProps) {
  return (
    <td
      data-slot="table-cell"
      className={cn(tableCellVariants({ align, tone }), className)}
      {...props}
    />
  );
}

interface TableCaptionProps extends React.ComponentProps<'caption'> {}

function TableCaption({ className, ...props }: TableCaptionProps) {
  return (
    <caption
      data-slot="table-caption"
      className={cn('mt-4 text-body-sm text-fg-muted', className)}
      {...props}
    />
  );
}

export {
  Table as Root,
  VirtualTable as VirtualRoot,
  TableHeader as Header,
  TableBody as Body,
  TableFooter as Footer,
  TableHead as Head,
  TableRow as Row,
  TableCell as Cell,
  TableCaption as Caption,
};
