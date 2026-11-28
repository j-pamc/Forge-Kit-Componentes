import type { Preview } from '@storybook/react-vite';
// The design system bundle: layers + tokens + reset + Tier 3 components.
// Requires `pnpm build` (turbo) so packages/styles/dist exists.
import '../packages/styles/dist/forgekc.css';

const preview: Preview = {
  parameters: {
    layout: 'centered',
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i
      }
    },
    // Every story is checked by the a11y addon (WCAG 2.2 AA in the UI).
    a11y: {
      test: 'todo'
    }
  }
};

export default preview;
