import { Badge } from 'design-system';
import { HStack, Text } from 'design-system/primitives';

interface AddedRoutineNoticeProps {
  file: string;
}

export function AddedRoutineNotice({ file }: AddedRoutineNoticeProps) {
  return (
    <HStack
      role="status"
      radius="xl"
      borderSide="all"
      border="default"
      surface="surface"
      variant="body-sm"
      isWrapping
      align="center"
      className="mb-6 animate-in gap-x-3 gap-y-1.5 px-4 py-3 duration-md fade-in"
    >
      <Badge size="small" variant="info">
        New
      </Badge>
      <Text tone="fg">Added from a template. Commit it to keep it in git:</Text>
      <Text as="code" font="mono" tone="muted" className="break-all">
        git add {file}
      </Text>
    </HStack>
  );
}
