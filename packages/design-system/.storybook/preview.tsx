import type { Preview } from '@storybook/react-vite';
import { Tooltip } from '../tooltip';
import { theme } from './theme';
import './preview.css';

const preview: Preview = {
  parameters: {
    layout: 'padded',
    a11y: { test: 'error' },
    backgrounds: { disabled: true },
    docs: { theme },
    options: { storySort: { order: ['Guidelines', 'Foundations', 'Primitives', 'Components'] } },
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
