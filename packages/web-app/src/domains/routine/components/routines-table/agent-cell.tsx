import { UserRound } from 'lucide-react';
import { Badge, Icon } from 'design-system';
import { Text } from 'design-system/primitives';
import { checkHasAccount, getAccountLabel } from 'domains/agent/utils';
import type { RoutineSummary } from 'domains/routine/types';

interface AgentCellProps {
  routine: RoutineSummary;
  hasSeveralAccounts: boolean;
}

export function AgentCell({ routine, hasSeveralAccounts }: AgentCellProps) {
  const account = getAccountLabel(routine.account);
  return (
    <>
      <Text
        as="div"
        font="mono"
        variant="body-sm"
        tone="fg"
        className="max-w-44 truncate"
        title={routine.model ?? routine.command ?? routine.agent}
      >
        {routine.model ?? routine.command ?? routine.agent}
      </Text>
      <Text as="div" variant="body-sm" tone="muted">
        {routine.agent}
        {routine.effort !== null && ` · effort ${routine.effort}`}
      </Text>
      {/* One login needs no label, so the account shows once routines run on more than one. */}
      {hasSeveralAccounts && checkHasAccount(routine.agent) && (
        <Badge
          size="small"
          variant="ghost"
          className="mt-1 max-w-44"
          title={`Runs on the ${account} account`}
        >
          <Icon icon={UserRound} size="xs" />
          <Text className="sr-only">Account </Text>
          <Text className="truncate">{account}</Text>
        </Badge>
      )}
    </>
  );
}
