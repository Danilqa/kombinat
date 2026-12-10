import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findCurrentSection, toReadingLine, toReadingLineTop, toScrollTarget } from './scroll-spy';

const VIEWPORT_HEIGHT = 900;
const ANCHOR = 500;
const HEIGHTS = [900, 640, 1200, 380, 760, 1500, 420, 300, 980, 260, 700, 220, 160, 140, 120];

function toTops(firstTop: number, heights: readonly number[]): number[] {
  return heights.map((_, index) =>
    heights.slice(0, index).reduce((top, height) => top + height, firstTop),
  );
}

const TOPS = toTops(180, HEIGHTS);
const DOCUMENT_HEIGHT = 180 + HEIGHTS.reduce((sum, height) => sum + height, 0) + 200;
const MAX_SCROLL = DOCUMENT_HEIGHT - VIEWPORT_HEIGHT;
const LINE = toReadingLine({
  anchor: ANCHOR,
  viewportHeight: VIEWPORT_HEIGHT,
  maxScroll: MAX_SCROLL,
  tops: TOPS,
});
const TAIL_START = MAX_SCROLL - (VIEWPORT_HEIGHT - ANCHOR);

test('the reading line stays at the anchor until the last screen, then slides to the bottom', () => {
  assert.equal(toReadingLineTop(LINE, 0), ANCHOR);
  assert.equal(toReadingLineTop(LINE, 2000), ANCHOR);
  assert.equal(toReadingLineTop(LINE, TAIL_START), ANCHOR);
  assert.equal(toReadingLineTop(LINE, TAIL_START + 100), ANCHOR + 100);
  assert.equal(toReadingLineTop(LINE, MAX_SCROLL), VIEWPORT_HEIGHT);
});

test('the current section is the last one whose top has reached the reading line', () => {
  const [, second = 0, third = 0] = TOPS;
  assert.equal(findCurrentSection(TOPS, LINE, 0), 0);
  assert.equal(findCurrentSection(TOPS, LINE, second - ANCHOR), 1);
  assert.equal(findCurrentSection(TOPS, LINE, second - ANCHOR - 5), 0);
  assert.equal(findCurrentSection(TOPS, LINE, third - ANCHOR - 3), 1);
  assert.equal(findCurrentSection(TOPS, LINE, MAX_SCROLL), TOPS.length - 1);
});

test('a section that one more pixel of scroll would reach counts as reached', () => {
  const [, second = 0] = TOPS;
  assert.equal(findCurrentSection(TOPS, LINE, second - ANCHOR - 0.5), 1);
  assert.equal(findCurrentSection(TOPS, LINE, second - ANCHOR - 1.5), 0);
});

test('the first section is current while no section has reached the reading line', () => {
  const tops = [700, 1400, 2100];
  const line = toReadingLine({ anchor: ANCHOR, viewportHeight: 900, maxScroll: 2000, tops });
  assert.equal(findCurrentSection(tops, line, 0), 0);
  assert.equal(findCurrentSection([], line, 300), 0);
});

test('a click scrolls the top of a section to the anchor while the page lets it', () => {
  TOPS.forEach((top, index) => {
    if (top < ANCHOR || top - ANCHOR > TAIL_START) return;
    const overshoot = toScrollTarget(top, LINE) - (top - ANCHOR);
    assert.ok(overshoot >= 0 && overshoot < 1, `section ${index}`);
  });
});

test('a click on a section of the last screen meets the sliding reading line halfway', () => {
  const tailTops = TOPS.filter(top => top - ANCHOR > TAIL_START);
  assert.ok(tailTops.length >= 3);
  for (const top of tailTops) {
    const overshoot = toScrollTarget(top, LINE) - (top - ANCHOR + TAIL_START) / 2;
    assert.ok(overshoot >= 0 && overshoot < 1);
  }
});

test('a click target stays inside the page', () => {
  assert.equal(toScrollTarget(-200, LINE), 0);
  assert.equal(toScrollTarget(DOCUMENT_HEIGHT + 500, LINE), MAX_SCROLL);
});

function toLandings(target: number): number[] {
  const landings = [Math.floor(target), Math.ceil(target), target];
  return target >= 1 ? [...landings, target - 0.5, target - 0.8] : landings;
}

function assertEverySectionBecomesCurrent(
  tops: readonly number[],
  maxScroll: number,
  viewportHeight = VIEWPORT_HEIGHT,
  anchor = ANCHOR,
) {
  const line = toReadingLine({ anchor, viewportHeight, maxScroll, tops });
  tops.forEach((top, index) => {
    const target = toScrollTarget(top, line);
    assert.ok(Number.isInteger(target), `section ${index} has a whole pixel target`);
    assert.ok(target >= 0 && target <= Math.max(0, maxScroll), `section ${index} in the page`);
    for (const scrollY of toLandings(target)) {
      assert.equal(
        findCurrentSection(tops, line, scrollY),
        index,
        `section ${index} at ${scrollY} of ${maxScroll}`,
      );
    }
  });
}

test('a click on any section makes it current where the browser lands, below its target too', () => {
  assertEverySectionBecomesCurrent(TOPS, MAX_SCROLL);
});

test('a first section shorter than the first screen starts the reading line above the second', () => {
  const tops = toTops(180, [120, 90, 150, 800, 600]);
  const line = toReadingLine({ anchor: ANCHOR, viewportHeight: 900, maxScroll: 1600, tops });
  assert.equal(toReadingLineTop(line, 0), 298);
  assert.equal(toReadingLineTop(line, 100), 398);
  assert.equal(toReadingLineTop(line, 300), ANCHOR);
  assert.equal(findCurrentSection(tops, line, 0), 0);
  assertEverySectionBecomesCurrent(tops, 1600);
});

test('every section of a page shorter than two screens can become current', () => {
  assertEverySectionBecomesCurrent(toTops(180, [300, 200, 150, 120]), 300);
});

test('every section of a page with little room to scroll can become current', () => {
  const tops = toTops(
    160,
    Array.from({ length: 10 }, () => 90),
  );
  assertEverySectionBecomesCurrent(tops, 120, 1300, 560);
  assertEverySectionBecomesCurrent(tops, 30, 1300, 560);
});

test('a page that does not scroll keeps its first section current', () => {
  const tops = toTops(160, [90, 90, 90]);
  const line = toReadingLine({ anchor: 560, viewportHeight: 1300, maxScroll: 0, tops });
  assert.equal(toScrollTarget(tops[2] ?? 0, line), 0);
  assert.equal(findCurrentSection(tops, line, 0), 0);
});

function toRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

test('in random layouts every section becomes current at its own target, given a few pixels of scroll each', () => {
  const random = toRandom(7);
  for (let run = 0; run < 5000; run += 1) {
    const viewportHeight = 400 + Math.floor(random() * 1400);
    const anchor = 120 + Math.floor(random() * (viewportHeight / 2));
    const firstTop = 100 + Math.floor(random() * 200);
    const isShort = random() < 0.5;
    const heights = Array.from({ length: 1 + Math.floor(random() * 30) }, () =>
      isShort ? 60 + Math.floor(random() * 120) : 60 + Math.floor(random() * 1500),
    );
    const tops = toTops(firstTop, heights);
    const documentHeight = firstTop + heights.reduce((sum, height) => sum + height, 0) + 150;
    const maxScroll = documentHeight - viewportHeight;
    if (maxScroll <= 0) continue;
    const line = toReadingLine({ anchor, viewportHeight, maxScroll, tops });
    assert.equal(findCurrentSection(tops, line, 0), 0);
    assert.equal(findCurrentSection(tops, line, maxScroll), tops.length - 1);
    const hasPixelsForEverySection = maxScroll >= 3 * tops.length;
    if (hasPixelsForEverySection)
      assertEverySectionBecomesCurrent(tops, maxScroll, viewportHeight, anchor);
  }
});
