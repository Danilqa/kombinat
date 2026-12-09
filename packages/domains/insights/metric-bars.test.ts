import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getMetricDayBars } from './metric-bars';

test('a metric has a bar per day, named by its day and total, with the last day highlighted', () => {
  const week = getMetricDayBars(
    [
      { date: '2026-12-08', total: 3 },
      { date: '2026-12-09', total: 1250 },
    ],
    true,
  );
  assert.deepEqual(
    week.map(({ label, caption, isHighlighted }) => [label, caption, isHighlighted]),
    [
      ['Tue 8 Dec: 3', 'Tue', false],
      ['Wed 9 Dec: 1,250', 'Wed', true],
    ],
  );
  const month = getMetricDayBars(
    Array.from({ length: 8 }, (_, index) => ({ date: `2026-12-0${index + 1}`, total: index })),
    false,
  );
  assert.deepEqual(
    month.map(bar => bar.caption),
    Array.from({ length: 8 }, () => null),
  );
});
