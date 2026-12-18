import { HStack } from 'design-system/primitives';
import { DOCS_PATH } from '../../constants';

export function DocsLink() {
  return (
    <HStack
      asChild
      align="center"
      radius="md"
      variant="body"
      weight="medium"
      tone="secondary"
      hoverTone="fg"
      className="h-8 px-2 transition-colors"
    >
      <a href={DOCS_PATH}>Docs</a>
    </HStack>
  );
}
