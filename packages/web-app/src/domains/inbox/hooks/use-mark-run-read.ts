import { useEffect } from 'react';

import { checkIsRunActive } from 'domains/run/status';
import type { RunRecord } from 'domains/run/types';
import { useMarkRunsRead } from '../queries';

export function useMarkRunRead(run: RunRecord | undefined) {
  const { mutate: markRunsRead } = useMarkRunsRead();
  const finishedRun = run === undefined || checkIsRunActive(run) ? null : run;
  const routine = finishedRun?.routine ?? null;
  const id = finishedRun?.id ?? null;
  useEffect(() => {
    if (routine !== null && id !== null) markRunsRead([{ routine, id }]);
  }, [routine, id, markRunsRead]);
}
