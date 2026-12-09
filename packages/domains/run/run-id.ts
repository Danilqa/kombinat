import { RUN_ID_WORDS } from './constants';
import { runIdSchema, type RunId } from './ids';

function toRunIdStamp(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}`;
  return `${time}-${pad(now.getDate())}${pad(now.getMonth() + 1)}${now.getFullYear()}`;
}

function toRunId(word: string, round: number, stamp: string): RunId {
  return runIdSchema.parse(`${word}${round === 1 ? '' : String(round)}-${stamp}`);
}

function findFreeRunIdWord(
  checkIsFree: (word: string) => boolean,
  random: () => number,
): string | undefined {
  const first = RUN_ID_WORDS[Math.floor(random() * RUN_ID_WORDS.length)];
  if (first !== undefined && checkIsFree(first)) return first;
  const free = RUN_ID_WORDS.filter(checkIsFree);
  return free[Math.floor(random() * free.length)];
}

export function createRunId(
  now = new Date(),
  checkIsTaken: (id: RunId) => boolean = () => false,
  random: () => number = Math.random,
): RunId {
  const stamp = toRunIdStamp(now);
  for (let round = 1; ; round += 1) {
    const word = findFreeRunIdWord(
      candidate => !checkIsTaken(toRunId(candidate, round, stamp)),
      random,
    );
    if (word !== undefined) return toRunId(word, round, stamp);
  }
}
