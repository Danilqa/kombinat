import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { isMatching, match } from 'ts-pattern';

import { routineNameSchema } from 'domains/routine/ids';
import { runIdSchema, type RunId } from 'domains/run/ids';
import { parseRunKey } from 'domains/run/run-key';
import { runTriggerSchema } from 'domains/run/schemas';
import type { RunKey, RunTrigger } from 'domains/run/types';
import { getRoutineNextRunAt } from 'domains/scheduler/utils';
import { runTui } from 'tui';
import { describeCron } from 'utils/cron';

import { config, DEFAULT_PORT } from './config';
import { ROUTINE_DEFAULTS_FILE } from './domains/routine/constants';
import { getRoutine, listRoutineFiles, loadRoutines } from './domains/routine/storage';
import {
  buildRoutine,
  listChainProblems,
  listRoutineDefaultsProblems,
  listRoutineProblems,
} from './domains/routine/utils';
import { replyToQueuedMessages, replyToRun, runRoutine } from './domains/run/runner';
import { ensureStateDirs, listRuns, readRunRecord } from './domains/run/storage';
import { readSchedulerState } from './domains/scheduler/storage';
import { startSchedulerLoop } from './domains/scheduler/tick';
import { connect } from './features/connect/connect';
import { runInit } from './features/init/init';
import { startKeepAwake } from './features/keep-awake/keep-awake';
import { login } from './features/login/login';
import { updateReadme } from './features/readme/readme';
import {
  buildWebAppIfStale,
  installDepsIfStale,
  pullLatest,
  startAutoPull,
  startReloadWatchers,
} from './features/self-update/reload';
import { getDaemonService } from './features/service/service';
import { startServer } from './server';

const USAGE = `kombinat, run from the folder that holds routines/ (init, connect and tui --url work anywhere)

  init [folder]             create package.json, example routines, README.md and .gitignore here
                            or in [folder] when they are missing, then install; --no-install skips it
  tui [--url <url>]         keyboard dashboard in the terminal (works over ssh), talks to the
                            running daemon, or to the one at --url
  connect <destination>     dashboard of a daemon on another machine through an ssh tunnel, in the
                            browser or with --tui in the terminal; --port is the daemon port
                            there (default ${DEFAULT_PORT}), for example connect admin@mac-mini --tui
  login <account>           sign an account in to Claude, or to Codex with --agent codex, so that
                            routines with account: <account> run on its plan, for example
                            login personal; login primary signs in the machine's own account
  list                      show routines from ./routines with next run and last status
  validate                  check every routine file: unknown settings, settings set twice,
                            the first error in each file and routines that start after a
                            missing routine or in a loop
  readme                    regenerate the routines table in README.md
  run <name>                run one routine now in the foreground (what the scheduler spawns)
  reply <name> <run id>     continue the run's agent session with the last message sent to it
                            from the dashboard or a webhook (what the daemon spawns)
  serve                     run the scheduler and the dashboard (what launchd or systemd runs);
                            pulls the main branch every 5 min, installs deps and restarts when
                            the lockfile changes; in a checkout of kombinat also builds the
                            dashboard and restarts when packages/ change
  pull                      git pull once, the way serve does it (ff-only, clean tree)
  dev                       take over from the daemon: scheduler + API from this checkout with no
                            auto-restart, plus the Vite dev server; Ctrl-C hands back to the daemon
  install                   start the daemon as a launchd agent on macOS or a systemd user service
                            on Linux
  uninstall                 stop the daemon and remove its launchd or systemd file
  status                    daemon and scheduler state
`;

const daemonService = getDaemonService();

interface CliOptions {
  trigger: RunTrigger;
  scheduledFor: string | null;
  runId: RunId | null;
  conversation: string | null;
  startedAfter: RunKey | null;
  flowRun: RunKey | null;
  watch: boolean;
  scheduler: boolean;
  url: string | null;
  remotePort: number;
  tui: boolean;
  install: boolean;
  agent: string;
}

function log(line: string): void {
  console.log(`${new Date().toISOString()} ${line}`);
}

function formatTime(iso: string | null | undefined): string {
  return iso ? new Date(iso).toLocaleString() : '-';
}

function parseTrigger(value: string): RunTrigger {
  const parsed = runTriggerSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`--trigger must be one of ${runTriggerSchema.options.join(', ')}`);
  }
  return parsed.data;
}

function parseRunId(value: string): RunId {
  if (!/^[\w-]+$/.test(value)) throw new Error('--run-id must be letters, digits, _ and -');
  return runIdSchema.parse(value);
}

function parseRunKeyFlag(flag: string, value: string | undefined): RunKey | null {
  if (value === undefined) return null;
  const key = parseRunKey(value);
  if (key === null) throw new Error(`--${flag} must be <routine>/<run id>, for example review/r1`);
  return key;
}

function parseUrl(value: string): string {
  const url = URL.parse(value);
  if (url === null || !['http:', 'https:'].includes(url.protocol)) {
    throw new Error('--url must be an http(s) URL, for example https://mac-mini.example.ts.net');
  }
  return value.replace(/\/+$/, '');
}

function parsePort(value: string): number {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('--port must be a number from 1 to 65535');
  }
  return port;
}

function checkFlag(isSet: boolean, flag: string, command: string | undefined, owner: string): void {
  if (isSet && command !== owner) throw new Error(`--${flag} only works with ${owner}`);
}

function startScheduler(options: CliOptions): () => void {
  return options.scheduler ? startSchedulerLoop(log) : () => undefined;
}

async function showTui(options: CliOptions): Promise<void> {
  await runTui(options.url ?? `http://127.0.0.1:${config.port}`);
  process.exit(0);
}

async function connectTo(destination: string | undefined, options: CliOptions): Promise<void> {
  if (destination === undefined) {
    throw new Error('connect needs an ssh destination, for example admin@mac-mini');
  }
  process.exit(await connect({ destination, remotePort: options.remotePort, tui: options.tui }));
}

function listRoutines(): void {
  for (const routine of loadRoutines()) {
    const last = listRuns(routine.name)[0];
    const when = routine.schedule === null ? 'manual' : describeCron(routine.schedule);
    console.log(
      [
        `${routine.enabled ? '●' : '○'} ${routine.name.padEnd(28)}`,
        routine.agent.padEnd(8),
        when.padEnd(32),
        `next ${formatTime(getRoutineNextRunAt(routine, [], new Date())).padEnd(22)}`,
        `last ${last ? `${last.status} ${formatTime(last.startedAt)}` : '-'}`,
      ].join(' '),
    );
  }
}

function listDefaultsProblems(): string[] {
  const file = path.join(config.routinesDir, ROUTINE_DEFAULTS_FILE);
  return fs.existsSync(file)
    ? listRoutineDefaultsProblems(file, fs.readFileSync(file, 'utf8'))
    : [];
}

function validateRoutines(): void {
  const files = listRoutineFiles(config.routinesDir);
  const sources = files.map(file => ({ file, source: fs.readFileSync(file, 'utf8') }));
  const routines = sources.flatMap(({ file, source }) => {
    try {
      return [buildRoutine(file, source)];
    } catch {
      return [];
    }
  });
  const names = files.map(file => routineNameSchema.parse(path.basename(file, '.md')));
  const problems = [
    ...listDefaultsProblems(),
    ...sources.flatMap(({ file, source }) => listRoutineProblems(file, source)),
    ...listChainProblems(routines, names),
  ];
  if (problems.length === 0) {
    console.log(`${files.length} routine(s) ok`);
    return;
  }
  for (const problem of problems) console.error(problem);
  process.exitCode = 1;
}

async function runOne(name: string | undefined, options: CliOptions): Promise<void> {
  if (name === undefined) throw new Error('run needs a routine name');
  ensureStateDirs();
  const routine = getRoutine(routineNameSchema.parse(name));
  const record = await runRoutine(routine, {
    trigger: options.trigger,
    scheduledFor: options.scheduledFor,
    runId: options.runId,
    conversation: options.conversation,
    startedAfter: options.startedAfter,
    flowRun: options.flowRun,
  });
  await replyToQueuedMessages(routine, record);
  console.log(JSON.stringify(record, null, 2));
  process.exitCode = isMatching({ status: 'succeeded' }, record) ? 0 : 1;
}

async function replyOne(name: string | undefined, runId: string | undefined): Promise<void> {
  if (name === undefined || runId === undefined) {
    throw new Error('reply needs a routine and a run id');
  }
  const routine = getRoutine(routineNameSchema.parse(name));
  const run = readRunRecord(routine.name, parseRunId(runId));
  if (run === null) throw new Error(`${name} has no run ${runId}`);
  const record = await replyToQueuedMessages(routine, await replyToRun(routine, run));
  console.log(JSON.stringify(record, null, 2));
}

async function loginTo(name: string | undefined, options: CliOptions): Promise<void> {
  if (name === undefined)
    throw new Error('login needs an account name, for example login personal');
  process.exitCode = await login(name, options.agent);
}

function serve(options: CliOptions): void {
  ensureStateDirs();
  const managed = config.managed ? ', managed' : '';
  log(
    `kombinat serve pid ${process.pid}, routines ${config.routinesDir}, state ${config.stateDir}${managed}`,
  );
  startKeepAwake(log);
  installDepsIfStale(log);
  buildWebAppIfStale(log);
  const stopScheduler = startScheduler(options);
  const server = startServer(log);
  const shutdown = (): void => {
    stopScheduler();
    server.close();
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
  if (!options.watch) return;
  if (config.managed) startAutoPull(log);
  startReloadWatchers(log, reason => {
    if (!config.managed) {
      log(`${reason}, restart serve to pick it up`);
      return;
    }
    log(`${reason}, exiting so the daemon restarts with the new code`);
    shutdown();
  });
}

function pull(): void {
  const result = pullLatest();
  console.log(`${result.status}: ${result.detail}`);
  process.exitCode = isMatching({ status: 'failed' }, result) ? 1 : 0;
}

function dev(options: CliOptions): void {
  const { workspaceRoot } = config;
  if (workspaceRoot === null)
    throw new Error('dev only works in a checkout of the kombinat repository');
  ensureStateDirs();
  const hadDaemon = daemonService.checkIsLoaded();
  if (hadDaemon) {
    daemonService.stop();
    log('stopped the installed daemon, this process takes over until Ctrl-C');
  }
  // Ticking here would make the daemon skip the missed runs of its own routines.
  const daemonFolder = hadDaemon ? daemonService.getDaemonFolder() : null;
  const isOtherFolder = daemonFolder !== null && daemonFolder !== config.projectRoot;
  if (isOtherFolder) log(`the daemon runs ${daemonFolder}, so the scheduler stays off here`);
  const stopScheduler = startScheduler({
    ...options,
    scheduler: options.scheduler && !isOtherFolder,
  });
  const server = startServer(log);
  const vite = spawn('pnpm', ['-s', '--filter', 'web-app', 'run', 'dev'], {
    cwd: workspaceRoot,
    stdio: 'inherit',
  });
  let closing = false;
  const handBack = (): void => {
    if (closing) return;
    closing = true;
    vite.kill('SIGTERM');
    stopScheduler();
    server.close();
    if (hadDaemon) {
      daemonService.start();
      log('the installed daemon started again');
    }
    process.exit(0);
  };
  process.on('SIGINT', handBack);
  process.on('SIGTERM', handBack);
  vite.on('exit', handBack);
}

function installDaemon(): void {
  const { file, hint } = daemonService.install();
  console.log(`installed ${file}\ndashboard: http://localhost:${config.port}`);
  if (hint !== null) console.log(hint);
}

function showStatus(): void {
  console.log(daemonService.getStatus());
  console.log(JSON.stringify(readSchedulerState(), null, 2));
}

function showUsage(command: string | undefined): void {
  if (command !== undefined) console.error(`unknown command "${command}"`);
  console.log(USAGE);
  process.exitCode = command === undefined ? 0 : 1;
}

async function main(): Promise<void> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      trigger: { type: 'string', default: 'manual' },
      'scheduled-for': { type: 'string' },
      'run-id': { type: 'string' },
      conversation: { type: 'string' },
      'started-after': { type: 'string' },
      'flow-run': { type: 'string' },
      'no-watch': { type: 'boolean', default: false },
      'no-scheduler': { type: 'boolean', default: false },
      url: { type: 'string' },
      port: { type: 'string' },
      tui: { type: 'boolean', default: false },
      'no-install': { type: 'boolean', default: false },
      agent: { type: 'string', default: 'claude' },
    },
  });
  const [command, name, runId] = positionals;
  checkFlag(values.conversation !== undefined, 'conversation', command, 'run');
  checkFlag(values['started-after'] !== undefined, 'started-after', command, 'run');
  checkFlag(values['flow-run'] !== undefined, 'flow-run', command, 'run');
  checkFlag(values.url !== undefined, 'url', command, 'tui');
  checkFlag(values.port !== undefined, 'port', command, 'connect');
  checkFlag(values.tui, 'tui', command, 'connect');
  checkFlag(values['no-install'], 'no-install', command, 'init');
  checkFlag(values.agent !== 'claude', 'agent', command, 'login');
  const options: CliOptions = {
    trigger: parseTrigger(values.trigger),
    scheduledFor: values['scheduled-for'] ?? null,
    runId: values['run-id'] === undefined ? null : parseRunId(values['run-id']),
    conversation: values.conversation ?? null,
    startedAfter: parseRunKeyFlag('started-after', values['started-after']),
    flowRun: parseRunKeyFlag('flow-run', values['flow-run']),
    watch: !values['no-watch'],
    scheduler: !values['no-scheduler'],
    url: values.url === undefined ? null : parseUrl(values.url),
    remotePort: parsePort(values.port ?? String(DEFAULT_PORT)),
    tui: values.tui,
    install: !values['no-install'],
    agent: values.agent,
  };

  await match(command)
    .with('init', () => {
      process.exitCode = runInit(name, options.install) ? 0 : 1;
    })
    .with('tui', () => showTui(options))
    .with('connect', () => connectTo(name, options))
    .with('login', () => loginTo(name, options))
    .with('list', listRoutines)
    .with('validate', validateRoutines)
    .with('readme', () =>
      console.log(updateReadme() ? 'README.md updated' : 'README.md already up to date'),
    )
    .with('run', () => runOne(name, options))
    .with('reply', () => replyOne(name, runId))
    .with('serve', () => serve(options))
    .with('pull', pull)
    .with('dev', () => dev(options))
    .with('install', installDaemon)
    .with('uninstall', () => console.log(`removed ${daemonService.uninstall()}`))
    .with('status', showStatus)
    .otherwise(showUsage);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
