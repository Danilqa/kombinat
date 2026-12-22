import { ShieldAlert } from 'lucide-react';
import { isMatching } from 'ts-pattern';
import { Callout } from 'design-system';
import { getAgentLabel } from 'domains/agent/utils';
import type { RunRecord } from 'domains/run/types';

interface BlockedActionsSummaryProps {
  run: RunRecord;
  titleId: string;
  isOne: boolean;
}

export function BlockedActionsSummary({ run, titleId, isOne }: BlockedActionsSummaryProps) {
  return (
    <>
      <Callout.Title id={titleId} icon={ShieldAlert} iconTone="warning">
        {isOne ? '1 action was blocked' : `${run.blockedActions.length} actions were blocked`}
      </Callout.Title>
      <Callout.Description>
        Nobody was there to approve {isOne ? 'it' : 'them'}, and {getAgentLabel(run.agent)} went on
        without {isOne ? 'it' : 'them'}.
        {isMatching('succeeded', run.status) && ' The run still counts as succeeded.'}
      </Callout.Description>
    </>
  );
}
