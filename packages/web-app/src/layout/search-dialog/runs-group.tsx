import { Command } from 'design-system';
import { getRunSearchExcerpt } from 'domains/run/runs-page';
import type { RunRecord } from 'domains/run/types';
import { RunCommandItem } from '@web-app/domains/run/components';
import { toRunValue } from './command-values';

interface RunsGroupProps {
  runs: RunRecord[];
  heading: string;
  search: string;
  onOpen: (run: RunRecord) => void;
}

export function RunsGroup({ runs, heading, search, onOpen }: RunsGroupProps) {
  if (runs.length === 0) return null;
  return (
    <Command.Group heading={heading}>
      {runs.map(run => (
        <RunCommandItem
          key={`${run.routine}/${run.id}`}
          run={run}
          value={toRunValue(run)}
          excerpt={getRunSearchExcerpt(run, search)}
          onSelect={() => onOpen(run)}
        />
      ))}
    </Command.Group>
  );
}
