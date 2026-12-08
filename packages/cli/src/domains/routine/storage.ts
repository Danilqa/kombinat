import fs from 'node:fs';
import path from 'node:path';

import type { RoutineName } from 'domains/routine/ids';

import { config } from '../../config';
import { ROUTINE_DEFAULTS_FILE } from './constants';
import type { Routine, RoutineDefaults } from './types';
import { buildRoutine, NO_ROUTINE_DEFAULTS, parseRoutineDefaults } from './utils';

export function listRoutineFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter(entry => entry.endsWith('.md'))
    .sort()
    .map(entry => path.join(dir, entry));
}

export function readRoutineDefaults(dir = config.routinesDir): RoutineDefaults {
  const file = path.join(dir, ROUTINE_DEFAULTS_FILE);
  if (!fs.existsSync(file)) return NO_ROUTINE_DEFAULTS;
  return parseRoutineDefaults(file, fs.readFileSync(file, 'utf8'));
}

export function loadRoutines(dir = config.routinesDir): Routine[] {
  const defaults = readRoutineDefaults(dir);
  return listRoutineFiles(dir).map(file =>
    buildRoutine(file, fs.readFileSync(file, 'utf8'), defaults),
  );
}

export function getRoutine(name: RoutineName, dir = config.routinesDir): Routine {
  const routine = loadRoutines(dir).find(candidate => candidate.name === name);
  if (!routine) throw new Error(`Unknown routine "${name}" (looked in ${dir})`);
  return routine;
}
