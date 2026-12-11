import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DAY_MS, HOUR_MS, MINUTE_MS } from 'utils/date-time';

import { readDemoLoadedAt, saveDemoVisit, type DemoStorage } from './demo-visit';

const FIRST_LOAD = new Date('2026-12-09T14:00:00.000Z').getTime();

function createStorage(): DemoStorage {
  const items = new Map<string, string>();
  return {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  };
}

test('a first visit starts the demo now', () => {
  assert.equal(readDemoLoadedAt(createStorage(), FIRST_LOAD), FIRST_LOAD);
});

test('a reload or a new tab within an hour goes on with the demo it left', () => {
  const storage = createStorage();
  saveDemoVisit(storage, { loadedAt: FIRST_LOAD, seenAt: FIRST_LOAD + 5 * HOUR_MS });
  assert.equal(readDemoLoadedAt(storage, FIRST_LOAD + 5 * HOUR_MS + 59 * MINUTE_MS), FIRST_LOAD);
});

test('an hour away, or a day since it began, starts a fresh demo', () => {
  const storage = createStorage();
  saveDemoVisit(storage, { loadedAt: FIRST_LOAD, seenAt: FIRST_LOAD + 10 * MINUTE_MS });
  const later = FIRST_LOAD + 70 * MINUTE_MS;
  assert.equal(readDemoLoadedAt(storage, later), later);
  saveDemoVisit(storage, { loadedAt: FIRST_LOAD, seenAt: FIRST_LOAD + DAY_MS });
  const nextDay = FIRST_LOAD + DAY_MS + MINUTE_MS;
  assert.equal(readDemoLoadedAt(storage, nextDay), nextDay);
});

test('a demo without storage, or with a value it cannot read, starts now', () => {
  const storage = createStorage();
  storage.setItem('kombinat-website:demo-visit', '{"loadedAt":"soon"}');
  assert.equal(readDemoLoadedAt(storage, FIRST_LOAD), FIRST_LOAD);
  const blocked: DemoStorage = {
    getItem: () => {
      throw new Error('The storage is blocked');
    },
    setItem: () => {
      throw new Error('The storage is blocked');
    },
  };
  assert.equal(readDemoLoadedAt(blocked, FIRST_LOAD), FIRST_LOAD);
  saveDemoVisit(blocked, { loadedAt: FIRST_LOAD, seenAt: FIRST_LOAD });
  assert.equal(readDemoLoadedAt(null, FIRST_LOAD), FIRST_LOAD);
});
