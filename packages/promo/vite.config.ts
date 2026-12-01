import path from 'node:path';
import { defineConfig } from 'vite';
import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const promoRoot = import.meta.dirname;

export default defineConfig({
  root: promoRoot,
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  build: {
    outDir: path.join(promoRoot, 'dist'),
    emptyOutDir: true,
  },
  server: {
    port: 5175,
  },
});
