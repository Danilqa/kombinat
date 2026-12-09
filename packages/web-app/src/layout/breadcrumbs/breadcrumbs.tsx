import type { ReactNode } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { Icon, PageHeader, Text } from 'design-system';

interface Crumb {
  label: string;
  to?: string;
}

interface CrumbLabelProps {
  crumb: Crumb;
  hasBackArrow: boolean;
}

function CrumbLabel({ crumb, hasBackArrow }: CrumbLabelProps) {
  if (crumb.to) {
    return (
      <Text
        asChild
        variant="nav"
        weight="medium"
        tone="muted"
        hoverTone="fg"
        className="group flex min-w-0 items-center gap-1.5 py-1 transition-colors"
      >
        <Link to={crumb.to}>
          {hasBackArrow && (
            <Icon
              icon={ArrowLeft}
              size="sm"
              className="shrink-0 transition-transform duration-md ease-out-quint group-hover:-translate-x-0.5"
            />
          )}
          <span className="truncate">{crumb.label}</span>
        </Link>
      </Text>
    );
  }
  return (
    <Text aria-current="page" variant="nav" weight="medium" tone="fg" className="min-w-0 truncate">
      {crumb.label}
    </Text>
  );
}

interface BreadcrumbsProps {
  crumbs: Crumb[];
  aside?: ReactNode;
}

export function Breadcrumbs({ crumbs, aside }: BreadcrumbsProps) {
  return (
    <PageHeader.Bar>
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex min-w-0 items-center gap-2">
            {crumbs.map((crumb, index) => (
              <li key={crumb.label} className="flex min-w-0 items-center gap-2">
                {index > 0 && (
                  <Icon icon={ChevronRight} size="sm" tone="faint" className="shrink-0" />
                )}
                <CrumbLabel crumb={crumb} hasBackArrow={index === 0} />
              </li>
            ))}
          </ol>
        </nav>
        {aside && (
          <div className="ml-auto flex max-w-full min-w-0 items-center justify-end gap-3">
            {aside}
          </div>
        )}
      </div>
    </PageHeader.Bar>
  );
}
