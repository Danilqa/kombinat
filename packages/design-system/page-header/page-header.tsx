import type { ReactNode } from 'react';
import { useHeightProperty } from '../hooks/use-height-property';
import { tv } from '../utils';

const pageHeaderTitleVariants = tv({
  base: 'min-w-0 text-title-lg wrap-anywhere text-fg',
  variants: {
    isMono: {
      true: 'font-mono',
      false: '',
    },
  },
});

interface PageHeaderTitleProps {
  children: ReactNode;
  isMono?: boolean;
  className?: string;
}

function PageHeaderTitle({ children, isMono = false, className }: PageHeaderTitleProps) {
  return <h1 className={pageHeaderTitleVariants({ isMono, className })}>{children}</h1>;
}

interface PageHeaderBarProps {
  children: ReactNode;
}

function PageHeaderBar({ children }: PageHeaderBarProps) {
  const ref = useHeightProperty('--page-header-height');
  return (
    <>
      <div aria-hidden="true" className="scroll-fade top-below-page-header" />
      <div ref={ref} className="sticky top-below-app-header z-header mb-3 bg-page pb-3">
        {children}
      </div>
    </>
  );
}

interface PageHeaderAsideProps {
  children: ReactNode;
}

function PageHeaderAside({ children }: PageHeaderAsideProps) {
  return <span className="text-body-sm text-fg-muted tabular-nums">{children}</span>;
}

interface PageHeaderProps {
  title: string;
  count?: ReactNode;
  aside?: ReactNode;
}

function PageHeader({ title, count, aside }: PageHeaderProps) {
  return (
    <PageHeaderBar>
      {/* As tall as the controls an aside holds, so the title sits at one height on every page. */}
      <div className="flex min-h-8 flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex min-w-0 items-center gap-2">
          <PageHeaderTitle>{title}</PageHeaderTitle>
          {count !== undefined && <PageHeaderAside>{count}</PageHeaderAside>}
        </div>
        {aside}
      </div>
    </PageHeaderBar>
  );
}

export {
  PageHeader as Root,
  PageHeaderBar as Bar,
  PageHeaderTitle as Title,
  PageHeaderAside as Aside,
};
