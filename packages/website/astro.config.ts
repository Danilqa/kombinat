import { copyFile, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import type { AstroIntegration } from 'astro';
import babel from '@rolldown/plugin-babel';
import { reactCompilerPreset } from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineBuildInfo } from 'web-app/build-info';
import { DOCS_SIDEBAR } from './src/docs-sidebar';

const websiteRoot = import.meta.dirname;

const checkIsIndexed = (page: string) => {
  const { pathname } = new URL(page);
  return ['/', '/changelog', '/docs'].includes(pathname) || pathname.startsWith('/docs/');
};

const toAddress = (link: string) =>
  link.replace(/\/index\.html(?=[#?]|$)/, '/').replace(/\.html(?=[#?]|$)/, '');

const finishHtml = (html: string) =>
  html
    .replace(
      /(href|content)="((?:https:\/\/kombinat\.tech)?\/[^"]*?\.html(?:[#?][^"]*)?)"/g,
      (_, attribute: string, link: string) => `${attribute}="${toAddress(link)}"`,
    )
    .replaceAll('<table>', '<table tabindex="0">');

const finishPages: AstroIntegration = {
  name: 'finish-pages',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const root = fileURLToPath(dir);
      const files = await readdir(root, { recursive: true });
      const pages = files.filter(file => file.endsWith('.html'));
      for (const page of pages) {
        const file = path.join(root, page);
        await writeFile(file, finishHtml(await readFile(file, 'utf8')));
        const folder = file.slice(0, -'.html'.length);
        const isFolder = await stat(folder).then(
          stats => stats.isDirectory(),
          () => false,
        );
        if (isFolder && !pages.includes(path.relative(root, path.join(folder, 'index.html')))) {
          await copyFile(file, path.join(folder, 'index.html'));
        }
      }
    },
  },
};

export default defineConfig({
  site: 'https://kombinat.tech',
  trailingSlash: 'never',
  build: { format: 'file' },
  server: { port: 5174 },
  integrations: [
    react(),
    sitemap({ filter: checkIsIndexed }),
    starlight({
      title: 'Kombinat docs',
      description: 'How to run AI agents on a schedule or webhook with Kombinat.',
      favicon: '/favicon.svg',
      disable404Route: true,
      customCss: ['./src/docs.css'],
      expressiveCode: {
        themes: [
          {
            name: 'kombinat',
            type: 'dark',
            colors: {
              'editor.background': '#1d1c21',
              'editor.foreground': '#cfcfd3',
              'editor.selectionBackground': '#6b9cff59',
              focusBorder: '#ffffff80',
              'scrollbarSlider.background': '#47474d',
              'scrollbarSlider.hoverBackground': '#8b8b92',
            },
            tokenColors: [
              { settings: { foreground: '#cfcfd3' } },
              {
                scope: ['comment', 'punctuation.definition.comment'],
                settings: { foreground: '#8b8b92' },
              },
              {
                scope: ['punctuation', 'meta.brace', 'keyword.operator', 'markup.list'],
                settings: { foreground: '#a3a3a9' },
              },
              {
                scope: ['string', 'markup.inline.raw', 'markup.fenced_code'],
                settings: { foreground: '#f5b08a' },
              },
              {
                scope: ['constant', 'support.constant', 'variable.other.constant'],
                settings: { foreground: '#e3a7c9' },
              },
              {
                scope: [
                  'keyword',
                  'storage',
                  'entity.name.tag',
                  'entity.name.function',
                  'support.function',
                  'support.type.property-name',
                  'entity.other.attribute-name',
                ],
                settings: { foreground: '#b9a8ff' },
              },
              {
                scope: ['markup.heading', 'entity.name.section', 'markup.bold'],
                settings: { foreground: '#ececee' },
              },
            ],
          },
        ],
        defaultProps: { frame: 'code' },
        styleOverrides: {
          borderRadius: '8px',
          borderWidth: '1px',
          borderColor: 'rgba(255, 255, 255, 0.045)',
          codeBackground: '#1d1c21',
          codeForeground: '#cfcfd3',
          codeFontFamily: 'var(--sl-font-mono)',
          codeFontSize: 'var(--font-size-body-sm)',
          codeLineHeight: '1.625',
          codePaddingBlock: '12px',
          codePaddingInline: '16px',
          codeSelectionBackground: 'rgba(107, 156, 255, 0.35)',
          uiFontFamily: 'var(--sl-font)',
          uiFontSize: 'var(--font-size-body-sm)',
          focusBorder: 'rgba(255, 255, 255, 0.5)',
          scrollbarThumbColor: '#47474d',
          scrollbarThumbHoverColor: '#8b8b92',
          frames: {
            shadowColor: 'transparent',
            frameBoxShadowCssValue: 'none',
            editorBackground: '#1d1c21',
            terminalBackground: '#1d1c21',
            editorTabBarBackground: '#1d1c21',
            editorTabBarBorderBottomColor: 'rgba(255, 255, 255, 0.045)',
            editorActiveTabBackground: '#1d1c21',
            editorActiveTabForeground: '#8b8b92',
            editorActiveTabIndicatorTopColor: 'transparent',
            editorActiveTabIndicatorBottomColor: 'transparent',
            terminalTitlebarBackground: '#1d1c21',
            terminalTitlebarForeground: '#8b8b92',
            terminalTitlebarBorderBottomColor: 'rgba(255, 255, 255, 0.045)',
            terminalTitlebarDotsOpacity: '0',
            inlineButtonBackground: '#ffffff',
            inlineButtonBackgroundIdleOpacity: '0',
            inlineButtonBackgroundHoverOrFocusOpacity: '0.035',
            inlineButtonBackgroundActiveOpacity: '0.07',
            inlineButtonForeground: '#a3a3a9',
            inlineButtonBorder: 'transparent',
            inlineButtonBorderOpacity: '0',
            tooltipSuccessBackground: 'transparent',
            tooltipSuccessForeground: 'transparent',
          },
        },
      },
      editLink: { baseUrl: 'https://github.com/Danilqa/kombinat/edit/main/packages/website/' },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/Danilqa/kombinat' }],
      sidebar: DOCS_SIDEBAR,
      components: {
        Header: './src/layouts/docs-header.astro',
        PageTitle: './src/layouts/docs-page-title.astro',
        ThemeProvider: './src/layouts/docs-theme-provider.astro',
        ThemeSelect: './src/layouts/docs-theme-select.astro',
      },
    }),
    finishPages,
  ],
  vite: {
    define: defineBuildInfo(),
    plugins: [babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
    resolve: {
      alias: {
        // web-app imports its own files through this alias.
        '@web-app': path.join(websiteRoot, '..', 'web-app', 'src'),
      },
    },
    build: { chunkSizeWarningLimit: 1000 },
  },
});
