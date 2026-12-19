import { UserRound } from 'lucide-react';
import { Badge, Icon } from 'design-system';
import { HStack, Text } from 'design-system/primitives';
import { checkHasAccount, getAccountLabel } from 'domains/agent/utils';
import type { RoutineSummary } from 'domains/routine/types';

interface AgentCellProps {
  routine: RoutineSummary;
  hasSeveralAccounts: boolean;
}

export function AgentCell({ routine, hasSeveralAccounts }: AgentCellProps) {
  const account = getAccountLabel(routine.account);
  const name = routine.model ?? routine.command ?? routine.agent;
  return (
    <HStack align="center" gap="1.5">
      <Text
        font="mono"
        variant="body-sm"
        tone="fg"
        className="max-w-44 truncate"
        title={`${name} · ${routine.agent}${routine.effort === null ? '' : ` · effort ${routine.effort}`}`}
      >
        {name}
      </Text>
      {routine.effort !== null && (
        <Text variant="body-sm" tone="muted" groupHoverTone="fg">
          {routine.effort}
          <Text className="sr-only"> effort</Text>
        </Text>
      )}
      {/* One login needs no label, so the account shows once routines run on more than one. */}
      {hasSeveralAccounts && checkHasAccount(routine.agent) && (
        <Badge
          size="small"
          variant="ghost"
          className="max-w-32"
          title={`Runs on the ${account} account`}
        >
          <Icon icon={UserRound} size="xs" />
          <Text className="sr-only">Account </Text>
          <Text className="truncate">{account}</Text>
        </Badge>
      )}
    </HStack>
  );
}
