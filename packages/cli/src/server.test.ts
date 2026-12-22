import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { config } from './config';
import { checkIsCrossSite, startServer } from './server';

test('the dashboard, the TUI and curl can start runs', () => {
  assert.equal(
    checkIsCrossSite({ 'sec-fetch-site': 'same-origin', host: '127.0.0.1:7433' }),
    false,
  );
  assert.equal(checkIsCrossSite({ host: '127.0.0.1:7433' }), false);
  assert.equal(
    checkIsCrossSite({
      origin: 'https://mac-mini.tail1234.ts.net',
      host: 'mac-mini.tail1234.ts.net',
    }),
    false,
  );
});

test('a page from another site cannot start runs', () => {
  assert.equal(checkIsCrossSite({ 'sec-fetch-site': 'cross-site', host: '127.0.0.1:7433' }), true);
  assert.equal(checkIsCrossSite({ 'sec-fetch-site': 'same-site', host: 'mac-mini.ts.net' }), true);
  assert.equal(checkIsCrossSite({ origin: 'https://evil.example', host: '127.0.0.1:7433' }), true);
});

test('the dashboard is served from its build, its hashed assets cached for good and its text gzipped', async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kombinat-server-'));
  const dist = path.join(tmp, 'web-app');
  Object.assign(config, {
    stateDir: path.join(tmp, 'state'),
    routinesDir: path.join(tmp, 'routines'),
    webAppDist: dist,
    port: 0,
  });
  fs.mkdirSync(config.stateDir);
  fs.mkdirSync(config.routinesDir);
  const server = startServer(() => undefined);
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  await new Promise(resolve => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address !== null && typeof address === 'object');
  const { port } = address;
  const get = async (pathname: string, encoding = 'identity') => {
    const response = await fetch(`http://127.0.0.1:${port}${pathname}`, {
      headers: { 'accept-encoding': encoding },
    });
    return {
      status: response.status,
      type: response.headers.get('content-type'),
      cache: response.headers.get('cache-control'),
      vary: response.headers.get('vary'),
      encoding: response.headers.get('content-encoding'),
      text: await response.text(),
    };
  };

  assert.deepEqual(await get('/'), {
    status: 200,
    type: 'text/plain; charset=utf-8',
    cache: null,
    vary: null,
    encoding: null,
    text: 'kombinat API is up. Run `pnpm build` to get the dashboard here.\n',
  });

  fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(dist, 'index.html'), '<p>index</p>');
  fs.writeFileSync(path.join(dist, 'assets', 'app-1a2b.js'), 'run()');
  fs.writeFileSync(path.join(dist, 'icon.png'), 'png');
  fs.writeFileSync(path.join(tmp, 'secret.txt'), 'secret');

  const index = {
    status: 200,
    type: 'text/html; charset=utf-8',
    cache: 'no-cache',
    vary: 'accept-encoding',
    encoding: null,
    text: '<p>index</p>',
  };
  assert.deepEqual(await get('/'), index);
  assert.deepEqual(await get('/routines/demo'), index);
  assert.deepEqual(await get('/assets'), index);
  assert.deepEqual(await get('/%2E%2E/secret.txt'), index);
  assert.deepEqual(await get('/', 'gzip, br'), { ...index, encoding: 'gzip' });
  assert.deepEqual(await get('/assets/app-1a2b.js', 'gzip'), {
    status: 200,
    type: 'text/javascript; charset=utf-8',
    cache: 'public, max-age=31536000, immutable',
    vary: 'accept-encoding',
    encoding: 'gzip',
    text: 'run()',
  });
  assert.deepEqual(await get('/icon.png', 'gzip'), {
    status: 200,
    type: 'image/png',
    cache: 'no-cache',
    vary: 'accept-encoding',
    encoding: null,
    text: 'png',
  });
  assert.deepEqual(await get('/icon.webp'), index);
});
