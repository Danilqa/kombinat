import { box } from './terminal/box';
import { S, text } from './terminal/text';
import type { Line } from './terminal/text';

const SAVE_RUN: [string, string] = ['x', 'save the open run as a Markdown file'];

const HELP: Array<[string, string]> = [
  ['↑ ↓  j k', 'move'],
  ['enter  l  →', 'open, expand a tool call'],
  ['esc  h  ←', 'back'],
  ['tab  shift-tab', 'next / previous panel'],
  ['1  2  0', 'routines / runs / detail'],
  ['g  G', 'top / bottom (G follows a running run)'],
  ['ctrl-d  ctrl-u', 'half page down / up'],
  ['pgdn  pgup', 'page down / up'],
  ['[  ]', 'previous / next routine tab'],
  ['{  }', 'previous / next transcript item'],
  ['e', 'expand or collapse every tool call'],
  ['r', 'run the selected routine now'],
  ['L', 'run the selected routine once later'],
  ['s', 'settings: how long runs are kept'],
  ['R  ctrl-r', 'refresh now'],
  ['?', 'toggle this help'],
  ['q  ctrl-c', 'quit'],
];

export function helpPopup(width: number, height: number): Line[] {
  const popupWidth = Math.min(64, width - 4);
  // The line of x is the newest. The shortest terminals keep the lines they always had.
  const help =
    HELP.length + 3 <= height
      ? HELP.flatMap(entry => (entry[0] === 'e' ? [entry, SAVE_RUN] : [entry]))
      : HELP;
  const keys: Line[] = help.map(([keys, label]) => [
    text(` ${keys.padEnd(18)}`, S.boldCyan),
    text(label),
  ]);
  // Drop the spacing and the footer when the terminal is too short for them.
  const body =
    keys.length + 5 <= height ? [[], ...keys, [], [text(' any key closes', S.dim)]] : keys;
  return box({
    title: 'Keys',
    width: popupWidth,
    height: body.length + 2,
    body,
    isFocused: true,
    footer: 'esc',
    tone: 'popup',
  });
}
