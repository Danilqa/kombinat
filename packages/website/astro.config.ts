import path from 'node:path';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import babel from '@rolldown/plugin-babel';
import { reactCompilerPreset } from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const websiteRoot = import.meta.dirname;

export default defineConfig({
  site: 'https://kombinat.tech',
  trailingSlash: 'never',
  build: { format: 'file' },
  server: { port: 5174 },
  integrations: [react()],
  vite: {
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
