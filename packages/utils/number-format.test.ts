import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  formatAddedShare,
  formatBytes,
  formatCount,
  formatNumber,
  formatPercent,
  formatShare,
  formatSignedPercent,
} from './number-format';

test('bytes read in the largest decimal unit, with a decimal only below ten', () => {
  assert.equal(formatBytes(1_834_000_000), '1.8 GB');
  assert.equal(formatBytes(494_380_000_000), '494 GB');
  assert.equal(formatBytes(2_000_000_000_000), '2 TB');
  assert.equal(formatBytes(512_000_000), '512 MB');
  assert.equal(formatBytes(4_000_000_000_000_000), '4,000 TB');
  assert.equal(formatBytes(1536), '1.5 kB');
  assert.equal(formatBytes(26), '26 B');
  assert.equal(formatBytes(0), '0 B');
});

test('a number groups its thousands', () => {
  assert.equal(formatNumber(12_345), '12,345');
  assert.equal(formatNumber(1_250_000), '1,250,000');
  assert.equal(formatNumber(7), '7');
});

test('a count names its noun, in the plural unless it is one', () => {
  assert.equal(formatCount(1, 'run'), '1 run');
  assert.equal(formatCount(0, 'run'), '0 runs');
  assert.equal(formatCount(3, 'planned run'), '3 planned runs');
});

test('a percent is whole', () => {
  assert.equal(formatPercent(0.234), '23%');
  assert.equal(formatPercent(0), '0%');
  assert.equal(formatPercent(1.2), '120%');
});

test('a signed percent shows its sign, except at zero', () => {
  assert.equal(formatSignedPercent(0.18), '+18%');
  assert.equal(formatSignedPercent(-0.5), '-50%');
  assert.equal(formatSignedPercent(0.001), '0%');
});

test('a share under 1% reads as <1%, and none as 0%', () => {
  assert.equal(formatShare(0.25), '25%');
  assert.equal(formatShare(0.0025), '<1%');
  assert.equal(formatShare(0.007), '<1%');
  assert.equal(formatShare(0), '0%');
});

test('an added share reads with a plus, and as <1% only when it would round to none', () => {
  assert.equal(formatAddedShare(0.25), '+25%');
  assert.equal(formatAddedShare(0.007), '+1%');
  assert.equal(formatAddedShare(0.004), '<1%');
  assert.equal(formatAddedShare(0), '+0%');
});
