import fs from 'node:fs';
import path from 'node:path';

import { getScheduleLabel } from 'domains/routine/utils';

import { config } from '../../config';
import { loadRoutines } from '../../domains/routine/storage';
import type { Routine } from '../../domains/routine/types';

const START = '<!-- routines:start -->';
const END = '<!-- routines:end -->';

export function renderRoutinesTable(
  routinesDir = config.routinesDir,
  readmeDir = path.dirname(routinesDir),
): string {
  const linkDir = path.relative(readmeDir, routinesDir);
  const rows = loadRoutines(routinesDir)
    .sort(
      (a, b) =>
        Number(Boolean(b.schedule)) - Number(Boolean(a.schedule)) || a.name.localeCompare(b.name),
    )
    .map(r => `| [${r.name}](${linkDir}/${r.name}.md) | ${describeWhen(r)} | ${r.description} |`);
  return ['| Routine | When | What it does |', '| - | - | - |', ...rows].join('\n');
}

function describeWhen(routine: Routine): string {
  const events = [
    ...(routine.webhook ? ['webhook'] : []),
    ...(routine.poll === null ? [] : ['poll']),
  ].join(' and ');
  if (events === '') return getScheduleLabel(routine.schedule);
  return routine.schedule === null
    ? `On ${events}`
    : `${getScheduleLabel(routine.schedule)} and on ${events}`;
}

export const renderRoutinesSection = (routinesDir = config.routinesDir): string =>
  `${START}\n${renderRoutinesTable(routinesDir)}\n${END}`;

export function updateReadme(
  file = path.join(config.projectRoot, 'README.md'),
  routinesDir = config.routinesDir,
): boolean {
  const source = fs.readFileSync(file, 'utf8');
  const start = source.indexOf(START);
  const end = source.indexOf(END);
  if (start === -1 || end === -1) throw new Error(`README.md needs ${START} and ${END} markers`);
  const next = `${source.slice(0, start + START.length)}\n${renderRoutinesTable(routinesDir, path.dirname(file))}\n${source.slice(end)}`;
  if (next === source) return false;
  fs.writeFileSync(file, next);
  return true;
}
