import { use, type ComponentType, type ReactElement } from 'react';
import { matchPath } from 'react-router';

const RETRY_MS = 1000;
const LONGEST_RETRY_MS = 10_000;
const FAILED_LOADS_BEFORE_RELOAD = 3;
const RELOADED_AT_KEY = 'kombinat:reloaded-for-page-at';
const RELOAD_PAUSE_MS = 60_000;

export interface LazyPage {
  path: string;
  load: () => Promise<ComponentType>;
}

const loadedPages = new Map<LazyPage, ReactElement>();
const loadingPages = new Map<LazyPage, Promise<ReactElement>>();

export function toLazyPage<Name extends string>(
  path: string,
  load: () => Promise<Record<Name, ComponentType>>,
  name: Name,
): LazyPage {
  return { path, load: async () => (await load())[name] };
}

function checkHasReloadedLately(): boolean {
  try {
    return Date.now() - Number(sessionStorage.getItem(RELOADED_AT_KEY)) < RELOAD_PAUSE_MS;
  } catch {
    return true;
  }
}

function reloadForPage() {
  try {
    sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()));
  } catch {
    return;
  }
  window.location.reload();
}

async function loadWithRetries(page: LazyPage, failures = 0): Promise<ComponentType> {
  try {
    return await page.load();
  } catch {
    if (failures + 1 === FAILED_LOADS_BEFORE_RELOAD && !checkHasReloadedLately()) reloadForPage();
    const delayMs = Math.min(RETRY_MS * 2 ** failures, LONGEST_RETRY_MS);
    await new Promise(resolve => setTimeout(resolve, delayMs));
    return loadWithRetries(page, failures + 1);
  }
}

function keepLoadedPage(page: LazyPage, Page: ComponentType): ReactElement {
  const element = <Page />;
  loadedPages.set(page, element);
  return element;
}

function loadForShowing(page: LazyPage): Promise<ReactElement> {
  const loading =
    loadingPages.get(page) ?? loadWithRetries(page).then(Page => keepLoadedPage(page, Page));
  loadingPages.set(page, loading);
  return loading;
}

export function preloadLazyPages(pages: LazyPage[]) {
  for (const page of pages) {
    if (loadedPages.has(page) || loadingPages.has(page)) continue;
    page.load().then(
      Page => keepLoadedPage(page, Page),
      () => undefined,
    );
  }
}

export async function loadLazyPageAt(pages: LazyPage[], pathname: string): Promise<void> {
  const page = pages.find(({ path }) => matchPath(path, pathname) !== null);
  if (page !== undefined) await loadForShowing(page);
}

interface LazyPageViewProps {
  page: LazyPage;
}

export function LazyPageView({ page }: LazyPageViewProps) {
  return loadedPages.get(page) ?? use(loadForShowing(page));
}
