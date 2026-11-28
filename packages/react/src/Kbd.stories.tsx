import type { Meta, StoryObj } from '@storybook/react-vite';
import { Kbd } from './Kbd';

const meta = {
  title: 'Foundations/Kbd',
  component: Kbd,
  tags: ['autodocs'],
  args: { keys: ['Mod', 'K'] }
} satisfies Meta<typeof Kbd>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Windows and Linux render Mod as Ctrl. */
export const Windows: Story = { args: { platform: 'other' } };

/** macOS renders Mod as ⌘ and glues it to the next key. */
export const Mac: Story = { args: { platform: 'mac' } };

/** Explicit keys without Mod. */
export const ExplicitKeys: Story = { args: { keys: ['Shift', 'Enter'] } };

/** A single key. */
export const SingleKey: Story = { args: { keys: ['Escape'] } };

/** Three keys with two modifiers. */
export const LongChord: Story = { args: { keys: ['Mod', 'Shift', 'P'], platform: 'other' } };

/** No keys: nothing is rendered. */
export const Empty: Story = { args: { keys: [] } };

/** A tip gives the shortcut a description. */
export const WithTooltip: Story = {
  args: { keys: ['Mod', '/'], tooltip: 'Show all keyboard shortcuts' }
};

/** Colour overrides for a branded surface. */
export const WithColor: Story = {
  args: { keys: ['Mod', 'S'], color: '#1f2937', background: '#eef2ff' }
};

/** The command palette shortcut in a CRM workspace. */
export const Realistic: Story = {
  args: {
    keys: ['Mod', 'K'],
    platform: 'mac',
    tooltip: 'Open the command palette'
  }
};
