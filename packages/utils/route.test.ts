import assert from 'node:assert/strict';
import { test } from 'node:test';

import { z } from 'zod';

import { okSchema } from './response';
import {
  defineRoute,
  defineStreamRoute,
  dispatchRoute,
  getRoutePath,
  matchRoute,
  toPathSegments,
} from './route';
import type { RouteHandlers, RouteTarget } from './route';

const BOOKS = {
  getBooks: defineRoute({
    method: 'GET',
    path: '/api/books',
    body: null,
    response: z.array(z.string()),
  }),
  getBook: defineRoute({ method: 'GET', path: '/api/books/:id', body: null, response: z.string() }),
  getNewBooks: defineRoute({
    method: 'GET',
    path: '/api/books/new',
    body: null,
    response: z.array(z.string()),
  }),
  lendBook: defineRoute({
    method: 'POST',
    path: '/api/shelves/:shelf/books/:id/lend',
    body: z.object({ to: z.string() }),
    response: okSchema,
  }),
};

interface Visit {
  reader: string;
}

const HANDLERS: RouteHandlers<typeof BOOKS, Visit, string> = {
  getBooks: (_, visit) => `books for ${visit.reader}`,
  getBook: ({ id }) => `book ${id}`,
  getNewBooks: () => 'new books',
  lendBook: ({ shelf, id }, visit) => `${id} from ${shelf} to ${visit.reader}`,
};

const VISIT: Visit = { reader: 'ada' };

test('a route keeps its method, path and schemas', () => {
  assert.equal(BOOKS.lendBook.method, 'POST');
  assert.equal(BOOKS.lendBook.path, '/api/shelves/:shelf/books/:id/lend');
  assert.deepEqual(BOOKS.lendBook.body.parse({ to: 'ada' }), { to: 'ada' });
  assert.deepEqual(BOOKS.lendBook.response.parse({ ok: true }), { ok: true });
  assert.equal(BOOKS.getBooks.body, null);
});

test('a stream route has a method and a path only', () => {
  assert.deepEqual(defineStreamRoute({ method: 'GET', path: '/api/events' }), {
    method: 'GET',
    path: '/api/events',
  });
});

test('the path of a route has each param encoded in its place', () => {
  assert.equal(getRoutePath(BOOKS.getBooks, {}), '/api/books');
  assert.equal(
    getRoutePath(BOOKS.lendBook, { shelf: 'top shelf', id: 'a/b?c' }),
    '/api/shelves/top%20shelf/books/a%2Fb%3Fc/lend',
  );
});

test('a path without the value of a param is an error', () => {
  const route: RouteTarget = { method: 'GET', path: '/api/books/:id' };
  assert.throws(() => getRoutePath(route, {}), /\/api\/books\/:id needs a value for id/);
});

test('the segments of a path leave out the empty ones', () => {
  assert.deepEqual(toPathSegments('/api//books/'), ['api', 'books']);
  assert.deepEqual(toPathSegments('/'), []);
});

test('a request matches a route of its method, length and literal segments', () => {
  assert.deepEqual(
    matchRoute(BOOKS.lendBook, {
      method: 'POST',
      segments: ['api', 'shelves', 'top', 'books', '42', 'lend'],
    }),
    { shelf: 'top', id: '42' },
  );
  assert.deepEqual(matchRoute(BOOKS.getBooks, { method: 'GET', segments: ['api', 'books'] }), {});
});

test('a request of another method, length or literal does not match', () => {
  assert.equal(
    matchRoute(BOOKS.getBook, { method: 'POST', segments: ['api', 'books', '1'] }),
    null,
  );
  assert.equal(matchRoute(BOOKS.getBook, { method: 'GET', segments: ['api', 'books'] }), null);
  assert.equal(
    matchRoute(BOOKS.getBook, { method: 'GET', segments: ['api', 'books', '1', 'x'] }),
    null,
  );
  assert.equal(matchRoute(BOOKS.getBook, { method: 'GET', segments: ['api', 'films', '1'] }), null);
});

test('a param takes its segment as it came, without decoding it', () => {
  assert.deepEqual(
    matchRoute(BOOKS.getBook, { method: 'GET', segments: ['api', 'books', 'a%20b'] }),
    { id: 'a%20b' },
  );
});

test('a request goes to the handler of its route, with its params and the context', () => {
  assert.equal(
    dispatchRoute(BOOKS, HANDLERS, { method: 'GET', segments: ['api', 'books'] }, VISIT),
    'books for ada',
  );
  assert.equal(
    dispatchRoute(
      BOOKS,
      HANDLERS,
      { method: 'POST', segments: ['api', 'shelves', 'top', 'books', '42', 'lend'] },
      VISIT,
    ),
    '42 from top to ada',
  );
});

test('a literal segment wins over a param where two routes match', () => {
  assert.equal(
    dispatchRoute(BOOKS, HANDLERS, { method: 'GET', segments: ['api', 'books', 'new'] }, VISIT),
    'new books',
  );
  assert.equal(
    dispatchRoute(BOOKS, HANDLERS, { method: 'GET', segments: ['api', 'books', 'old'] }, VISIT),
    'book old',
  );
});

test('a request that no route matches has no answer', () => {
  assert.equal(
    dispatchRoute(BOOKS, HANDLERS, { method: 'DELETE', segments: ['api', 'books'] }, VISIT),
    null,
  );
  assert.equal(
    dispatchRoute(BOOKS, HANDLERS, { method: 'GET', segments: ['api', 'films'] }, VISIT),
    null,
  );
});
