import path from 'node:path';
import { defineConfig } from 'vite';
import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const websiteRoot = import.meta.dirname;

export default defineConfig({
  root: websiteRoot,
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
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
