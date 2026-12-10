import { HStack, Text } from 'design-system/primitives';

interface InboxSectionHeaderProps {
  label: string;
  count: number;
}

export function InboxSectionHeader({ label, count }: InboxSectionHeaderProps) {
  return (
    <HStack align="baseline" justify="between" gap="4" className="px-4 pt-4 pb-1.5">
      <Text as="h3" variant="eyebrow">
        {label}
      </Text>
      <Text variant="body-sm" tone="muted" isNumeric>
        {count}
      </Text>
    </HStack>
  );
}
