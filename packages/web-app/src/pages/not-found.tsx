import { Link } from 'react-router';
import { PageHeader } from 'design-system';
import { DocumentTitle } from '@web-app/layout';
import { ROUTINES_PATH } from '@web-app/paths';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center gap-1 py-16 text-center">
      <DocumentTitle title="Page not found" />
      <PageHeader.Title>Page not found</PageHeader.Title>
      <p className="text-body text-fg-muted">
        This page does not exist.{' '}
        <Link
          to={ROUTINES_PATH}
          className="font-medium text-fg-secondary underline-offset-4 transition-colors hover:text-fg hover:underline"
        >
          Back to routines
        </Link>
      </p>
    </div>
  );
}
