import type { Preview } from '@storybook/react-vite';
import { Tooltip } from '../tooltip';
import { theme } from './theme';
import './preview.css';

const COMPONENT_FOLDERS = import.meta.glob<Record<string, unknown>>('../*/index.ts', {
  eager: true,
});

const SERIALIZED_COMPONENT =
  /\{\s*\$\$typeof: Symbol\(react\.forward_ref\),\s*displayName: '([^']+)',\s*render: (?:function \w*\(\)\s*\{\}|\(\) => \{\})\s*\}/g;

function nameNamespaceParts() {
  for (const folderExports of Object.values(COMPONENT_FOLDERS)) {
    for (const [namespace, parts] of Object.entries(folderExports)) {
      if (typeof parts !== 'object' || parts === null) continue;
      for (const [part, component] of Object.entries(parts)) {
        const isComponent =
          typeof component === 'function' ||
          (typeof component === 'object' && component !== null && '$$typeof' in component);
        if (isComponent) {
          Object.defineProperty(component, 'displayName', {
            value: `${namespace}.${part}`,
            configurable: true,
          });
        }
      }
    }
  }
}

nameNamespaceParts();

const preview: Preview = {
  parameters: {
    layout: 'padded',
    a11y: { test: 'error' },
    backgrounds: { disabled: true },
    docs: {
      theme,
      source: {
        type: 'dynamic',
        transform: (code: string) => code.replace(SERIALIZED_COMPONENT, '$1'),
      },
    },
    options: {
      storySort: { order: ['Guidelines', 'Foundations', 'Primitives', 'Components', 'Website'] },
    },
  },
  tags: ['autodocs'],
  decorators: [
    Story => (
      <Tooltip.Provider delayDuration={300}>
        <Story />
      </Tooltip.Provider>
    ),
  ],
};

export default preview;
