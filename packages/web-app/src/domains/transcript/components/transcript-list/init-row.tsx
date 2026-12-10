import { HStack, Text } from 'design-system/primitives';
import type { InitItem } from 'domains/transcript/types';

interface InitRowProps {
  item: InitItem;
}

export function InitRow({ item }: InitRowProps) {
  return (
    <HStack variant="body-sm" tone="muted" isWrapping align="baseline" className="gap-x-3 gap-y-1">
      <Text variant="body" weight="medium" tone="fg">
        Session started
      </Text>
      {item.model !== null && (
        <Text font="mono" className="min-w-0 wrap-anywhere">
          {item.model}
        </Text>
      )}
      {item.cwd !== null && (
        <Text font="mono" className="min-w-0 wrap-anywhere">
          {item.cwd}
        </Text>
      )}
      {item.toolCount !== null && <Text isNumeric>{item.toolCount} tools</Text>}
      {item.permissionMode !== null && (
        <Text>
          permission mode <Text font="mono">{item.permissionMode}</Text>
        </Text>
      )}
    </HStack>
  );
}
