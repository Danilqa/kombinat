import { API_PATH_PREFIX } from 'domains/api/routes';

import { createDemoApi } from './api';
import { readDemoLoadedAt, saveDemoVisit, type DemoStorage } from './demo-visit';

function getLocalStorage(): DemoStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// The dashboard calls the daemon at /api on its own origin, so the demo answers those calls in the browser.
export function installDemoApi(): void {
  const storage = getLocalStorage();
  const loadedAt = readDemoLoadedAt(storage, Date.now());
  const rememberVisit = () => saveDemoVisit(storage, { loadedAt, seenAt: Date.now() });
  rememberVisit();
  window.addEventListener('pagehide', rememberVisit);
  document.addEventListener('visibilitychange', rememberVisit);
  const api = createDemoApi(new Date(loadedAt));
  const fetchFromNetwork = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.origin !== window.location.origin || !url.pathname.startsWith(API_PATH_PREFIX)) {
      return fetchFromNetwork(input, init);
    }
    return request.text().then(text => {
      const { status, body } = api.respond(request.method, url, text);
      return new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    });
  };
}
