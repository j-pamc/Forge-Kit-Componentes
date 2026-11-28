import type { StorybookConfig } from '@storybook/react-vite';

/**
 * T1.8 — Storybook base with the a11y addon.
 * Stories live next to the components they document.
 */
const config: StorybookConfig = {
  stories: ['../packages/react/src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-a11y'],
  framework: '@storybook/react-vite',
  core: {
    // no telemetry from the build machine (supply-chain and privacy policy)
    disableTelemetry: true
  }
};

export default config;
