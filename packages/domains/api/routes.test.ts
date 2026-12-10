import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toPathSegments, type RouteTarget } from 'utils/route';

import { AGENT_ROUTES } from '../agent/routes';
import { APPROVAL_ROUTES } from '../approval/routes';
import { CALENDAR_ROUTES } from '../calendar/routes';
import { DAEMON_ROUTES, DAEMON_STREAM_ROUTES } from '../daemon/routes';
import { INBOX_ROUTES } from '../inbox/routes';
import { INSIGHTS_ROUTES } from '../insights/routes';
import { RELEASE_ROUTES } from '../release/routes';
import { ROUTINE_ROUTES } from '../routine/routes';
import { RUN_ROUTES } from '../run/routes';
import { SETTINGS_ROUTES } from '../settings/routes';
import { API_PATH_PREFIX, API_ROUTES, API_STREAM_ROUTES } from './routes';

const DOMAIN_ROUTES = [
  AGENT_ROUTES,
  APPROVAL_ROUTES,
  CALENDAR_ROUTES,
  DAEMON_ROUTES,
  INBOX_ROUTES,
  INSIGHTS_ROUTES,
  RELEASE_ROUTES,
  ROUTINE_ROUTES,
  RUN_ROUTES,
  SETTINGS_ROUTES,
];

const ALL_ROUTES: RouteTarget[] = [
  ...Object.values(API_ROUTES),
  ...Object.values(API_STREAM_ROUTES),
];

function checkCanMatchOneRequest(first: RouteTarget, second: RouteTarget): boolean {
  const firstSegments = toPathSegments(first.path);
  const secondSegments = toPathSegments(second.path);
  return (
    first.method === second.method &&
    firstSegments.length === secondSegments.length &&
    firstSegments.every((segment, index) => {
      const other = secondSegments[index] ?? '';
      return segment === other || segment.startsWith(':') || other.startsWith(':');
    })
  );
}

test('the table holds every route of every domain, none under the name of another', () => {
  const domainKeys = DOMAIN_ROUTES.flatMap(routes => Object.keys(routes));
  assert.deepEqual(Object.keys(API_ROUTES).sort(), [...domainKeys].sort());
  assert.deepEqual(Object.keys(API_STREAM_ROUTES), Object.keys(DAEMON_STREAM_ROUTES));
});

test('every route is under the prefix of the API', () => {
  for (const route of ALL_ROUTES) assert.ok(route.path.startsWith(API_PATH_PREFIX), route.path);
});

test('no two routes can match the same request', () => {
  const overlaps = ALL_ROUTES.flatMap((route, index) =>
    ALL_ROUTES.slice(index + 1)
      .filter(other => checkCanMatchOneRequest(route, other))
      .map(other => `${route.method} ${route.path} and ${other.path}`),
  );
  assert.deepEqual(overlaps, []);
});
