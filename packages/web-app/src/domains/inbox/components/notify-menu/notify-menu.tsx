import { Bell, BellOff } from 'lucide-react';
import { isMatching, match } from 'ts-pattern';

import { Button, ButtonLabels, DropdownMenu, Tooltip, Icon } from 'design-system';
import { HStack, Text } from 'design-system/primitives';
import { DEFAULT_NOTIFY_LEVEL, NOTIFY_LEVELS } from 'domains/inbox/constants';
import { getNotifyLevelLabel, getNotifyLevelShortLabel } from 'domains/inbox/notifications';
import type { RoutineName } from 'domains/routine/ids';
import { useNotificationPermission, type NotificationAccess } from '@web-app/hooks';
import { useInbox, useSetNotifyLevel } from '../../queries';

function getAccessNote(access: NotificationAccess): string {
  return match(access)
    .with(
      'default',
      'granted',
      () =>
        'Runs are grouped as in the Inbox. Notifications come while the dashboard is open, in a tab or as the app.',
    )
    .with('denied', () => 'This browser blocks notifications. Allow them in its site settings.')
    .with(
      'insecure',
      () => 'Browsers show notifications only on localhost or HTTPS. Open the dashboard there.',
    )
    .with(
      'unsupported',
      () =>
        "This browser can't show notifications. On iPhone, add the dashboard to the Home Screen first.",
    )
    .exhaustive();
}

interface NotifyMenuProps {
  routine: RoutineName;
}

export function NotifyMenu({ routine }: NotifyMenuProps) {
  const { data } = useInbox({ isPolling: true });
  const [access, requestPermission] = useNotificationPermission();
  const { mutate, error, isPending, variables, reset } = useSetNotifyLevel(routine);
  const level = isPending ? variables : (data?.notify[routine] ?? DEFAULT_NOTIFY_LEVEL);
  const isOn = !isMatching('never', level);
  const isShown = isOn && isMatching('granted', access);

  function changeLevel(value: string) {
    const next = NOTIFY_LEVELS.find(option => option === value);
    if (next === undefined) return;
    mutate(next);
    if (!isMatching('never', next)) void requestPermission();
  }

  // The row has no room for a message on phones, so it points at the menu instead.
  return (
    <Tooltip.Root
      open={error !== null}
      onOpenChange={isOpen => {
        if (!isOpen) reset();
      }}
    >
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Tooltip.Trigger asChild>
            {/* Phones have room for the icon only. Every level shares the width of the longest. */}
            <Button variant="tertiary" size="small" isActive={isOn} isIconOnPhone tapArea="around">
              <ButtonLabels
                labels={NOTIFY_LEVELS.map(option => (
                  <HStack as="span" align="center" justify={isOn ? 'center' : 'end'} gap="1.5">
                    {isShown ? <Icon icon={Bell} size="sm" /> : <Icon icon={BellOff} size="sm" />}
                    <Text className="max-sm:sr-only">
                      Notify: {getNotifyLevelShortLabel(option)}
                    </Text>
                  </HStack>
                ))}
                shown={NOTIFY_LEVELS.indexOf(level)}
              />
              <Text className="sr-only"> for {routine}</Text>
            </Button>
          </Tooltip.Trigger>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content className="w-64">
          <DropdownMenu.Label>Notify me about</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={level} onValueChange={changeLevel}>
            {NOTIFY_LEVELS.map(option => (
              <DropdownMenu.RadioItem key={option} value={option}>
                {getNotifyLevelLabel(option)}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          {isOn && isMatching('default', access) && (
            <>
              <DropdownMenu.Separator />
              <DropdownMenu.Item onSelect={() => void requestPermission()}>
                <Icon icon={Bell} size="sm" />
                Allow in this browser
              </DropdownMenu.Item>
            </>
          )}
          <Text
            as="p"
            variant="caption"
            weight="normal"
            tone="muted"
            className="px-2.5 pt-1 pb-1.5"
          >
            {getAccessNote(access)}
          </Text>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
      <Tooltip.Content role="alert" collisionPadding={8} tone="negative" className="max-w-64">
        {error?.message}
      </Tooltip.Content>
    </Tooltip.Root>
  );
}
