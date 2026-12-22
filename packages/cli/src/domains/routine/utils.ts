import os from 'node:os';
import path from 'node:path';

import { PRIMARY_ACCOUNT } from 'domains/agent/constants';
import type { AgentName } from 'domains/agent/types';
import { checkCanKeepMemory } from 'domains/agent/utils';
import { ALL_GROUPS, NO_GROUP, ROUTINE_NAME_PATTERN } from 'domains/routine/constants';
import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import { chainConditionSchema } from 'domains/routine/schemas';
import type { ChainCondition } from 'domains/routine/types';
import { listChainLoops } from 'domains/routine/chain';
import { MAX_METRICS, MAX_RETRIES, MAX_RUNS, METRIC_NAME_PATTERN } from 'domains/run/constants';
import { parseTokenCount } from 'domains/run/tokens';
import { parseCron } from 'utils/cron';
import { getErrorMessage } from 'utils/error';

import { getAgent, parseAccountName, parseAgentName } from '../agent/registry';
import type { AgentSettings } from '../agent/types';
import { ROUTINE_DEFAULT_SETTINGS, ROUTINE_SETTINGS } from './constants';
import type { Routine, RoutineDefaults, RoutineDefaultSetting, RoutineSetting } from './types';

type FrontmatterValue = string | number | boolean;
type Frontmatter = Record<string, FrontmatterValue>;

interface ParsedSettings {
  data: Frontmatter;
  repeatedKeys: string[];
}

interface ParsedFrontmatter extends ParsedSettings {
  body: string;
}

export const NO_ROUTINE_DEFAULTS: RoutineDefaults = { after: null };

const DEFAULT_TIMEOUT_MINUTES = 55;

const DEFAULT_CHAIN_CONDITION: ChainCondition = 'succeeds';

const DEFAULT_POLL_MINUTES = 5;

const MAX_TYPO_DISTANCE = 2;

function parseScalar(raw: string): FrontmatterValue {
  const value = raw.trim();
  if (/^".*"$/.test(value) || /^'.*'$/.test(value)) return value.slice(1, -1);
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null' || value === '~') return '';
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

function parseSettings(text: string, lineName: string): ParsedSettings {
  const data: Frontmatter = {};
  const repeatedKeys: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const separator = line.indexOf(':');
    const key = line.slice(0, separator).trim();
    if (separator === -1 || !key) {
      throw new Error(`${lineName} "${line}" must look like key: value`);
    }
    if (Object.hasOwn(data, key) && !repeatedKeys.includes(key)) repeatedKeys.push(key);
    data[key] = parseScalar(line.slice(separator + 1));
  }
  return { data, repeatedKeys };
}

export function parseFrontmatter(source: string): ParsedFrontmatter {
  const found = /^---\r?\n(?<head>[\s\S]*?)\r?\n---\r?\n?(?<body>[\s\S]*)$/.exec(source);
  if (!found?.groups) throw new Error('must start with a frontmatter block between --- lines');
  return {
    ...parseSettings(found.groups['head'] ?? '', 'frontmatter line'),
    body: (found.groups['body'] ?? '').trim(),
  };
}

function readValue(data: Frontmatter, key: RoutineSetting): FrontmatterValue | undefined {
  return data[key];
}

function readString(data: Frontmatter, key: RoutineSetting): string | null {
  const value = readValue(data, key);
  return value === undefined || value === '' ? null : String(value);
}

function readAfter(data: Frontmatter, defaults: RoutineDefaults): string | null {
  if (readValue(data, 'after') === false) return null;
  return readString(data, 'after') ?? defaults.after;
}

function readNumber(data: Frontmatter, key: RoutineSetting): number | null {
  const value = readString(data, key);
  if (value === null) return null;
  const number = Number(value);
  if (Number.isNaN(number)) throw new Error(`${key} must be a number`);
  return number;
}

function readTokenCount(data: Frontmatter, key: RoutineSetting): number | null {
  const value = readString(data, key);
  if (value === null) return null;
  const count = parseTokenCount(value);
  if (count === null) {
    throw new Error(`${key} must be a number of tokens, such as 500k, 2M or 3000000`);
  }
  return count;
}

function readBoolean(data: Frontmatter, key: RoutineSetting): boolean | null {
  const value = readValue(data, key);
  if (value === undefined || value === '') return null;
  if (typeof value !== 'boolean') throw new Error(`${key} must be true or false`);
  return value;
}

function readRetries(data: Frontmatter): number {
  const retries = Number(readString(data, 'retries') ?? 0);
  if (!Number.isInteger(retries) || retries < 0 || retries > MAX_RETRIES) {
    throw new Error(`retries must be a whole number from 0 to ${MAX_RETRIES}`);
  }
  return retries;
}

function readRunCount(data: Frontmatter, key: RoutineSetting): number {
  const count = Number(readString(data, key) ?? 1);
  if (!Number.isInteger(count) || count < 1 || count > MAX_RUNS) {
    throw new Error(`${key} must be a whole number from 1 to ${MAX_RUNS}`);
  }
  return count;
}

function readSchedule(data: Frontmatter): string | null {
  const schedule = readString(data, 'schedule');
  return schedule === 'manual' ? null : schedule;
}

interface ChainSettings {
  startsAfter: RoutineName | null;
  startsWhen: ChainCondition | null;
  approval: boolean;
}

function readChain(data: Frontmatter): ChainSettings {
  const startsAfter = readString(data, 'startsAfter');
  const startsWhen = readString(data, 'startsWhen');
  const approval = readBoolean(data, 'approval') ?? false;
  if (startsAfter === null) {
    if (startsWhen !== null) throw new Error('startsWhen needs startsAfter');
    if (approval)
      throw new Error('approval needs startsAfter, the routine whose result you approve');
    return { startsAfter: null, startsWhen: null, approval: false };
  }
  if (!ROUTINE_NAME_PATTERN.test(startsAfter)) {
    throw new Error('startsAfter must be the name of a routine, in lowercase kebab-case');
  }
  const condition = chainConditionSchema.safeParse(startsWhen ?? DEFAULT_CHAIN_CONDITION);
  if (!condition.success) {
    throw new Error(`startsWhen must be one of ${chainConditionSchema.options.join(', ')}`);
  }
  return {
    startsAfter: routineNameSchema.parse(startsAfter),
    startsWhen: condition.data,
    approval,
  };
}

function readMetrics(data: Frontmatter): string[] {
  const names = (readString(data, 'metrics') ?? '')
    .split(',')
    .map(name => name.trim())
    .filter(name => name !== '');
  const wrong = names.find(name => !METRIC_NAME_PATTERN.test(name));
  if (wrong !== undefined) {
    throw new Error(
      `metrics must be names of letters, digits and _ that start with a letter, separated by commas, got ${wrong}`,
    );
  }
  const repeated = names.find((name, index) => names.indexOf(name) !== index);
  if (repeated !== undefined) throw new Error(`metrics names ${repeated} more than once`);
  if (names.length > MAX_METRICS) throw new Error(`metrics holds at most ${MAX_METRICS} names`);
  return names;
}

interface PollSettings {
  poll: string | null;
  pollMinutes: number | null;
}

function readPoll(data: Frontmatter): PollSettings {
  const poll = readString(data, 'poll');
  const minutes = readNumber(data, 'pollMinutes');
  if (poll === null) {
    if (minutes !== null) throw new Error('pollMinutes needs poll');
    return { poll: null, pollMinutes: null };
  }
  const pollMinutes = minutes ?? DEFAULT_POLL_MINUTES;
  if (!Number.isInteger(pollMinutes) || pollMinutes < 1) {
    throw new Error('pollMinutes must be a whole number of minutes, 1 or more');
  }
  return { poll, pollMinutes };
}

function readGroup(data: Frontmatter): string | null {
  const group = readString(data, 'group');
  if (group === null) return null;
  if (!ROUTINE_NAME_PATTERN.test(group)) throw new Error('group must be lowercase kebab-case');
  if (group === ALL_GROUPS) {
    throw new Error(`group cannot be ${ALL_GROUPS}, which shows every routine`);
  }
  if (group === NO_GROUP) {
    throw new Error(`group cannot be ${NO_GROUP}, which shows the routines without a group`);
  }
  return group;
}

function withFile<T>(file: string, read: () => T): T {
  try {
    return read();
  } catch (error) {
    throw new Error(`${file}: ${getErrorMessage(error)}`, { cause: error });
  }
}

function readAgentSettings(data: Frontmatter, agent: AgentName): AgentSettings {
  return getAgent(agent).resolveSettings({
    model: readString(data, 'model'),
    fallbackModel: readString(data, 'fallbackModel'),
    effort: readString(data, 'effort'),
    permissionMode: readString(data, 'permissionMode'),
    command: readString(data, 'command'),
    maxBudgetUsd: readNumber(data, 'maxBudgetUsd'),
    maxBudgetTokens: readTokenCount(data, 'maxBudgetTokens'),
    onUsageLimit: readString(data, 'onUsageLimit'),
    account: parseAccountName(readString(data, 'account') ?? PRIMARY_ACCOUNT),
    onAgentGiveUp: readString(data, 'onAgentGiveUp'),
  });
}

export function parseRoutineDefaults(file: string, source: string): RoutineDefaults {
  const { data } = withFile(file, () => parseSettings(source, 'line'));
  return { after: readAfter(data, NO_ROUTINE_DEFAULTS) };
}

function readRoutineName(file: string, data: Frontmatter): string {
  const fileName = path.basename(file, '.md');
  const name = readString(data, 'name') ?? fileName;
  if (name !== fileName) {
    throw new Error(`${file}: frontmatter name "${name}" must match the file name "${fileName}"`);
  }
  if (!ROUTINE_NAME_PATTERN.test(name)) {
    throw new Error(`${file}: name must be lowercase kebab-case`);
  }
  return name;
}

function readCwd(file: string, data: Frontmatter): string {
  const cwd = readString(data, 'cwd');
  if (cwd === null) {
    throw new Error(`${file}: cwd is required, set it to the folder the agent works in`);
  }
  return cwd;
}

interface WebhookSettings {
  webhook: boolean;
  webhookGate: string | null;
}

function readWebhook(file: string, data: Frontmatter): WebhookSettings {
  const webhook = withFile(file, () => readBoolean(data, 'webhook')) ?? false;
  const webhookGate = readString(data, 'webhookGate');
  if (webhookGate !== null && !webhook) throw new Error(`${file}: webhookGate needs webhook: true`);
  return { webhook, webhookGate };
}

function readCheck(file: string, data: Frontmatter, schedule: string | null): string | null {
  const check = readString(data, 'check');
  if (check !== null && schedule === null) {
    throw new Error(`${file}: check runs only at scheduled times, add a schedule or remove check`);
  }
  return check;
}

interface RunLimits {
  runs: number;
  maxParallel: number;
}

function readRunLimits(file: string, data: Frontmatter): RunLimits {
  const runs = withFile(file, () => readRunCount(data, 'runs'));
  const maxParallel = withFile(file, () => readRunCount(data, 'maxParallel'));
  if (maxParallel > runs) {
    throw new Error(`${file}: maxParallel must be at most runs, which is ${runs}`);
  }
  return { runs, maxParallel };
}

function readMemory(file: string, data: Frontmatter, agent: AgentName): boolean | null {
  const memory = withFile(file, () => readBoolean(data, 'memory'));
  if (memory === true && !checkCanKeepMemory(agent)) {
    throw new Error(`${file}: agent command has no memory, use claude or codex`);
  }
  return memory;
}

export function buildRoutine(
  file: string,
  source: string,
  defaults: RoutineDefaults = NO_ROUTINE_DEFAULTS,
): Routine {
  const { data, body } = withFile(file, () => parseFrontmatter(source));
  const name = readRoutineName(file, data);
  const schedule = readSchedule(data);
  if (schedule !== null) withFile(file, () => parseCron(schedule));
  const cwd = readCwd(file, data);
  if (!body) {
    throw new Error(`${file}: prompt body is empty, write the prompt below the frontmatter`);
  }
  const agent = withFile(file, () => parseAgentName(readString(data, 'agent') ?? 'claude'));
  const { webhook, webhookGate } = readWebhook(file, data);
  const check = readCheck(file, data, schedule);
  const { runs, maxParallel } = readRunLimits(file, data);
  const memory = readMemory(file, data, agent);
  const enabled = readValue(data, 'enabled');
  return {
    name: routineNameSchema.parse(name),
    description: readString(data, 'description') ?? '',
    group: withFile(file, () => readGroup(data)),
    schedule,
    cwd: cwd.replace(/^~(?=\/|$)/, os.homedir()),
    agent,
    ...withFile(file, () => readAgentSettings(data, agent)),
    enabled: enabled === undefined ? true : Boolean(enabled),
    webhook,
    webhookGate,
    ...withFile(file, () => readPoll(data)),
    timeoutMinutes:
      withFile(file, () => readNumber(data, 'timeoutMinutes')) ?? DEFAULT_TIMEOUT_MINUTES,
    retries: withFile(file, () => readRetries(data)),
    runs,
    maxParallel,
    memory: memory ?? false,
    metrics: withFile(file, () => readMetrics(data)),
    worktree: withFile(file, () => readBoolean(data, 'worktree')) ?? false,
    check,
    before: readString(data, 'before'),
    after: readAfter(data, defaults),
    ...withFile(file, () => readChain(data)),
    prompt: body,
    file,
  };
}

function getEditDistance(from: string, to: string): number {
  let previous = Array.from({ length: to.length + 1 }, (_, index) => index);
  for (let i = 1; i <= from.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= to.length; j += 1) {
      const substitution = (previous[j - 1] ?? 0) + (from[i - 1] === to[j - 1] ? 0 : 1);
      current.push(Math.min((previous[j] ?? 0) + 1, (current[j - 1] ?? 0) + 1, substitution));
    }
    previous = current;
  }
  return previous[to.length] ?? 0;
}

function checkIsRoutineSetting(key: string): key is RoutineSetting {
  return ROUTINE_SETTINGS.some(setting => setting === key);
}

function findSimilarSetting(key: string): RoutineSetting | null {
  let similar: RoutineSetting | null = null;
  let similarDistance = MAX_TYPO_DISTANCE + 1;
  for (const setting of ROUTINE_SETTINGS) {
    const distance = getEditDistance(key.toLowerCase(), setting.toLowerCase());
    if (distance < similarDistance) {
      similar = setting;
      similarDistance = distance;
    }
  }
  return similar;
}

function describeUnknownSetting(file: string, key: string): string {
  const similar = findSimilarSetting(key);
  const hint = similar === null ? '' : `, did you mean ${similar}?`;
  return `${file}: unknown setting ${key}${hint}`;
}

// The daemon ignores unknown and repeated settings, so only validate reports them.
export function listRoutineProblems(file: string, source: string): string[] {
  const problems: string[] = [];
  try {
    const { data, repeatedKeys } = withFile(file, () => parseFrontmatter(source));
    problems.push(
      ...Object.keys(data)
        .filter(key => !checkIsRoutineSetting(key))
        .map(key => describeUnknownSetting(file, key)),
      ...repeatedKeys.map(key => `${file}: ${key} is set more than once, the last one wins`),
    );
    buildRoutine(file, source);
  } catch (error) {
    problems.push(getErrorMessage(error));
  }
  return problems;
}

function checkIsRoutineDefaultSetting(key: string): key is RoutineDefaultSetting {
  return ROUTINE_DEFAULT_SETTINGS.some(setting => setting === key);
}

export function listRoutineDefaultsProblems(file: string, source: string): string[] {
  try {
    const { data, repeatedKeys } = withFile(file, () => parseSettings(source, 'line'));
    return [
      ...Object.keys(data)
        .filter(key => !checkIsRoutineDefaultSetting(key))
        .map(key =>
          checkIsRoutineSetting(key)
            ? `${file}: ${key} cannot have a default, only ${ROUTINE_DEFAULT_SETTINGS.join(', ')} can`
            : describeUnknownSetting(file, key),
        ),
      ...repeatedKeys.map(key => `${file}: ${key} is set more than once, the last one wins`),
    ];
  } catch (error) {
    return [getErrorMessage(error)];
  }
}

// Files that do not load are left out of routines, but a routine may still start after one of them.
export function listChainProblems(routines: Routine[], names: RoutineName[]): string[] {
  const missing = routines.flatMap(({ file, startsAfter }) =>
    startsAfter === null || names.includes(startsAfter)
      ? []
      : [
          `${file}: startsAfter names ${startsAfter}, but there is no routines/${startsAfter}.md. Fix the name or add that routine`,
        ],
  );
  const loops = listChainLoops(routines).map(loop => {
    const files = routines.filter(routine => loop.includes(routine.name)).map(({ file }) => file);
    const order = [...loop, ...loop.slice(0, 1)].join(' → ');
    return `${files.join(', ')}: startsAfter makes a loop, ${order}. Remove startsAfter from one of them`;
  });
  return [...missing, ...loops];
}
