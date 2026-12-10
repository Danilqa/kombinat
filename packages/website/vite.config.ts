import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { CHANGELOG_FILE_PATH } from 'domains/release/constants';
import { getGithubReleases } from 'domains/release/requests';
import { createApi } from 'utils/api';
import { getErrorMessage } from 'utils/error';
import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const websiteRoot = import.meta.dirname;

// A visitor's browser may call GitHub 60 times an hour, so the build saves the releases with the token of CI.
function saveChangelog(): Plugin {
  const token = process.env['GITHUB_TOKEN'];
  const github = createApi({
    baseUrl: 'https://api.github.com',
    timeoutMs: 30_000,
    headers: token === undefined ? {} : { authorization: `Bearer ${token}` },
  });
  return {
    name: 'save-changelog',
    apply: 'build',
    async generateBundle() {
      try {
        this.emitFile({
          type: 'asset',
          fileName: CHANGELOG_FILE_PATH.slice(1),
          source: JSON.stringify(await getGithubReleases(github)),
        });
      } catch (error) {
        this.warn(
          `The changelog reads GitHub in the browser, since its releases did not load: ${getErrorMessage(error)}`,
        );
      }
    },
  };
}

export default defineConfig({
  root: websiteRoot,
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss(), saveChangelog()],
  resolve: {
    alias: {
      // web-app imports its own files through this alias.
      '@web-app': path.join(websiteRoot, '..', 'web-app', 'src'),
    },
  },
  build: {
    outDir: path.join(websiteRoot, 'dist'),
    emptyOutDir: true,
    chunkSizeWarningLimit: 1000,
  },
  server: {
    port: 5174,
  },
});
