import type { Meta, StoryObj } from '@storybook/react-vite';
import { ShortcutPanel } from './ShortcutPanel';

/**
 * `onOpenChange` is a `null` placeholder: the docs site only renders stories whose args are
 * plain literals, and the required callback prop still has to be present in those args.
 */
const meta = {
  title: 'Components/ShortcutPanel',
  component: ShortcutPanel,
  tags: ['autodocs'],
  args: {
    open: true,
    onOpenChange: null,
    title: 'Keyboard shortcuts'
  }
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Rows grouped under Global, Page and Component scopes. */
export const Default: Story = {};

/** Scope headings are shown by default. */
export const Grouped: Story = { args: { groupBy: 'scope' } };

/** One flat list without scope headings. */
export const Ungrouped: Story = { args: { groupBy: 'none' } };

/** A search field filters the rows. */
export const Searchable: Story = { args: { searchable: true } };

/** No search field for a short list. */
export const NotSearchable: Story = { args: { searchable: false } };

/** Per-id key overrides are applied to the rendered Kbd elements. */
export const WithOverrides: Story = {
  args: { overrides: { save: ['Mod', 'S'], help: ['Mod', '/'] } }
};

/** Overrides for the dialog heading and row labels. */
export const CustomTexts: Story = {
  args: {
    title: 'Apollo shortcuts',
    texts: { title: 'Shortcuts in Apollo CRM', search: 'Find a command', empty: 'No matching shortcuts' }
  }
};

/** A CRM shortcut list with scope headings, search and saved overrides. */
export const Realistic: Story = {
  args: {
    title: 'Apollo CRM shortcuts',
    groupBy: 'scope',
    searchable: true,
    overrides: { 'command-palette': ['Mod', 'K'], save: ['Mod', 'S'] },
    texts: {
      title: 'Keyboard shortcuts',
      search: 'Search shortcuts',
      change: 'Change',
      recording: 'Press a new combination',
      empty: 'No shortcuts match your search'
    }
  }
};
