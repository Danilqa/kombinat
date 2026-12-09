import { Link } from 'react-router';
import { PageHeader } from 'design-system';
import { Text, VStack } from 'design-system/primitives';
import { DocumentTitle } from '@web-app/layout';
import { ROUTINES_PATH } from '@web-app/paths';

export function NotFoundPage() {
  return (
    <VStack align="center" gap="1" className="py-16 text-center">
      <DocumentTitle title="Page not found" />
      <PageHeader.Title>Page not found</PageHeader.Title>
      <Text as="p" variant="body" tone="muted">
        This page does not exist.{' '}
        <Text
          asChild
          hasHoverUnderline
          weight="medium"
          tone="secondary"
          hoverTone="fg"
          className="transition-colors"
        >
          <Link to={ROUTINES_PATH}>Back to routines</Link>
        </Text>
      </Text>
    </VStack>
  );
}
