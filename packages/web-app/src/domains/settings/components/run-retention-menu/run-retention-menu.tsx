import { Settings } from 'lucide-react';

import { Button, DropdownMenu, Icon, InlineError } from 'design-system';
import { Text } from 'design-system/primitives';
import { RUN_RETENTION_DAYS_OPTIONS } from 'domains/settings/constants';
import { getRunRetentionLabel } from 'domains/settings/utils';
import { useSettings, useUpdateRunRetention } from '../../queries';

const toOptionValue = (days: number | null): string => (days === null ? 'forever' : String(days));

export function RunRetentionMenu() {
  const { data } = useSettings();
  const { mutate, error } = useUpdateRunRetention();

  function changeRetention(value: string) {
    const days = RUN_RETENTION_DAYS_OPTIONS.find(option => toOptionValue(option) === value);
    if (days !== undefined) mutate(days);
  }

  return (
    <>
      {error && <InlineError message={error.message} />}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button variant="tertiary" size="icon-small" tapArea="around" aria-label="Settings">
            <Icon
              size="sm"
              icon={Settings}
              className="transition-transform duration-lg ease-out-quint group-data-[state=open]/button:rotate-45"
            />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content className="w-56">
          <DropdownMenu.Label>Keep runs for</DropdownMenu.Label>
          <DropdownMenu.RadioGroup
            value={data ? toOptionValue(data.runRetentionDays) : ''}
            onValueChange={changeRetention}
          >
            {RUN_RETENTION_DAYS_OPTIONS.map(days => (
              <DropdownMenu.RadioItem key={toOptionValue(days)} value={toOptionValue(days)}>
                {getRunRetentionLabel(days)}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <Text
            as="p"
            variant="caption"
            weight="normal"
            tone="muted"
            className="px-2.5 pt-1 pb-1.5"
          >
            Older runs and webhook calls are deleted right away, except the last run of each
            routine.
          </Text>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    </>
  );
}
