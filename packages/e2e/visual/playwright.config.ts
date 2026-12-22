import { defineConfig, devices } from '@playwright/test';
import { STORYBOOK_PORT, WEBSITE_PORT } from './servers';

export default defineConfig({
  testDir: '.',
  testMatch: '*.visual.ts',
  outputDir: 'test-results',
  snapshotPathTemplate: '{testDir}/screenshots/{projectName}/{arg}{ext}',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  // Screenshots do not depend on timing, so on CI they take every core instead of half of them.
  ...(process.env['CI'] ? { workers: '100%' } : {}),
  expect: {
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', scale: 'css', maxDiffPixels: 0 },
  },
  use: {
    timezoneId: 'UTC',
    locale: 'en-US',
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  },
  webServer: [
    { command: `node serve.ts ../../website/dist ${WEBSITE_PORT}`, port: WEBSITE_PORT },
    { command: `node serve.ts ../../design-system/dist ${STORYBOOK_PORT}`, port: STORYBOOK_PORT },
  ],
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } },
    },
    {
      name: 'phone',
      testMatch: 'pages.visual.ts',
      use: { ...devices['iPhone 14'], defaultBrowserType: 'chromium', deviceScaleFactor: 1 },
    },
  ],
});
