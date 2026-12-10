import type { ReactNode } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { Icon, PageHeader, cn } from 'design-system';
import { Text, HStack, Box } from 'design-system/primitives';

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
      <HStack
        asChild
        variant="nav"
        weight="medium"
        tone="muted"
        hoverTone="fg"
        align="center"
        gap="1.5"
        className="group min-w-0 py-1 transition-colors"
      >
        <Link to={crumb.to}>
          {hasBackArrow && (
            <Icon
              icon={ArrowLeft}
              size="sm"
              className="shrink-0 transition-transform duration-md ease-out-quint group-hover:-translate-x-0.5"
            />
          )}
          <Text className="truncate">{crumb.label}</Text>
        </Link>
      </HStack>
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
  title?: string;
}

export function Breadcrumbs({ crumbs, aside, title }: BreadcrumbsProps) {
  return (
    <PageHeader.Bar>
      <HStack isWrapping align="center" justify="between" gapX="6" gapY="2" className="min-h-8">
        <Box aria-label="Breadcrumb" as="nav" className="min-w-0">
          <HStack as="ol" align="center" gap="2" className="min-w-0">
            {crumbs.map((crumb, index) => (
              <HStack
                key={crumb.label}
                as="li"
                align="center"
                gap="2"
                className={cn('min-w-0', index === 0 && 'shrink-0')}
              >
                {index > 0 && (
                  <Icon icon={ChevronRight} size="sm" tone="faint" className="shrink-0" />
                )}
                <CrumbLabel crumb={crumb} hasBackArrow={index === 0} />
              </HStack>
            ))}
          </HStack>
        </Box>
        {aside && (
          <HStack align="center" justify="end" gap="3" className="ml-auto max-w-full min-w-0">
            {aside}
          </HStack>
        )}
      </HStack>
      {title !== undefined && (
        <PageHeader.Title className="mt-1 truncate">{title}</PageHeader.Title>
      )}
    </PageHeader.Bar>
  );
}
