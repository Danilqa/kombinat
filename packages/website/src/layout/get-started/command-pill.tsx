import { HStack, Text } from 'design-system/primitives';
import { CopyIconButton } from './copy-icon-button';

interface CommandPillProps {
  command: string;
}

export function CommandPill({ command }: CommandPillProps) {
  return (
    <HStack
      align="center"
      justify="between"
      gap="2"
      surface="glass"
      border="default"
      borderSide="all"
      radius="xl"
      className="w-full py-1 pr-1 pl-4"
    >
      <Text variant="body-sm" tone="fg" font="mono" className="min-w-0 py-1">
        <Text tone="faint">$ </Text>
        {command}
      </Text>
      <CopyIconButton text={command} label={`Copy ${command}`} />
    </HStack>
  );
}
