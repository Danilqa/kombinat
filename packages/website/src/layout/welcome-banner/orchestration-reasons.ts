import gears from './drawings/head-gears.svg?url';
import hardhat from './drawings/head-hardhat.svg?url';
import miner from './drawings/head-miner.svg?url';
import muffs from './drawings/head-muffs.svg?url';
import respirator from './drawings/head-respirator.svg?url';
import type { Reason } from './reason-list';

export const ORCHESTRATION_REASONS: Reason[] = [
  {
    worker: gears,
    title: 'Fallback models',
    text: 'When a model is overloaded or out of reach, the run moves on to the next one you listed.',
  },
  {
    worker: hardhat,
    title: 'Resumes after the limit',
    text: 'Hit the 5-hour or weekly limit, and the run picks up where it stopped once the window resets.',
  },
  {
    worker: muffs,
    title: 'Workflows',
    text: 'One routine hands its result to the next and waits for your approval where you ask.',
  },
  {
    worker: miner,
    title: 'Spending caps',
    text: 'A dollar or token budget and a timeout on every run. Nothing runs away.',
  },
  {
    worker: respirator,
    title: 'Queues',
    text: 'Webhooks, polled items and busy-time schedules wait their turn. Clear them anytime.',
  },
];
