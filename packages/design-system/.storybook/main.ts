import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';
import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { mergeConfig } from 'vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../*/*.mdx', '../*/*.stories.tsx', '../primitives/*/*.stories.tsx'],
  addons: [
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
    '@storybook/addon-mcp',
  ],
  features: { componentsManifest: true },
  staticDirs: ['./public'],
  core: { disableTelemetry: true },
  viteFinal: viteConfig =>
    mergeConfig(viteConfig, {
      plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
      build: { rolldownOptions: { output: { keepNames: true } } },
    }),
};

export default config;
