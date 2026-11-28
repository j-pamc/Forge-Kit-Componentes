import type { Meta, StoryObj } from '@storybook/react-vite';
import { Command } from './Command';

/**
 * The literal-args stories below are the ones the docs site can print and render. They carry command
 * data only; the Interactive story adds the required `onSelect` handlers for a working palette.
 */
const meta = {
  title: 'Components/Command',
  component: Command,
  tags: ['autodocs'],
  args: {
    label: 'Command palette',
    placeholder: 'Search projects, deals and actions',
    commands: [
      { id: 'new', label: 'New project', group: 'Project', keywords: ['create', 'add'], shortcut: ['Mod', 'N'] },
      { id: 'open', label: 'Open recent project', group: 'Project', shortcut: ['Mod', 'O'] },
      { id: 'settings', label: 'Open settings', group: 'App', shortcut: ['Mod', ','] },
      { id: 'archive', label: 'Archive project', group: 'Project', disabled: true }
    ]
  }
} as Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Closed palette; use it when the shortcut should open the palette on demand. */
export const Default: Story = {
  parameters: { docs: { description: { story: 'Keep the palette closed until the user invokes it.' } } }
};

/** Open palette; use it to document the grouped list. */
export const Open: Story = {
  args: { defaultOpen: true },
  parameters: { docs: { description: { story: 'Open the palette to show its groups and shortcuts.' } } }
};

/** Shortcuts; use them for commands that power users run often. */
export const Shortcuts: Story = {
  args: {
    defaultOpen: true,
    commands: [
      { id: 'new', label: 'New deal', group: 'CRM', shortcut: ['Mod', 'N'] },
      { id: 'search', label: 'Search contacts', group: 'CRM', shortcut: ['Mod', 'K'] },
      { id: 'reports', label: 'Open reports', group: 'App', shortcut: ['Mod', 'R'] }
    ]
  },
  parameters: { docs: { description: { story: 'Show a shortcut beside each frequent command.' } } }
};

/** Disabled command; use it for an action blocked by the current permissions. */
export const Disabled: Story = {
  args: {
    defaultOpen: true,
    commands: [
      { id: 'invite', label: 'Invite teammate', group: 'Team' },
      { id: 'billing', label: 'Manage billing', group: 'Team', disabled: true },
      { id: 'settings', label: 'Open settings', group: 'App' }
    ]
  },
  parameters: { docs: { description: { story: 'Keep unavailable commands visible but disabled.' } } }
};

/** Empty palette; use it when no actions are available in the current context. */
export const Empty: Story = {
  args: { defaultOpen: true, commands: [] },
  parameters: { docs: { description: { story: 'Explain the empty state instead of showing a blank dialog.' } } }
};

/** Custom binding; use it when another shortcut is already taken. */
export const CustomShortcut: Story = {
  args: { shortcut: 'Ctrl+Shift+P', placeholder: 'Type a command name' },
  parameters: { docs: { description: { story: 'Change the binding when the default conflicts with another tool.' } } }
};

/** CRM palette with project and app groups, keywords and real shortcut chips. */
export const Realistic: Story = {
  args: {
    defaultOpen: true,
    label: 'CRM command palette',
    placeholder: 'Search deals, contacts and actions',
    commands: [
      { id: 'deal', label: 'Create deal', group: 'Sales', keywords: ['opportunity', 'new'], shortcut: ['Mod', 'N'] },
      { id: 'contact', label: 'Add contact', group: 'Sales', keywords: ['person', 'lead'], shortcut: ['Mod', 'C'] },
      { id: 'pipeline', label: 'Open pipeline', group: 'Sales', shortcut: ['Mod', 'P'] },
      { id: 'report', label: 'Export sales report', group: 'Reports', keywords: ['csv', 'download'] },
      { id: 'archive', label: 'Archive deal', group: 'Sales', disabled: true }
    ]
  },
  parameters: { docs: { description: { story: 'Use this configuration for a grouped CRM command palette.' } } }
};

/** Working palette with real handlers; use it as the starting point for an app. */
export const Interactive: Story = {
  args: {
    defaultOpen: true,
    commands: [
      { id: 'deal', label: 'Create deal', group: 'Sales', onSelect: () => {} },
      { id: 'contact', label: 'Add contact', group: 'Sales', onSelect: () => {} }
    ]
  },
  parameters: { docs: { description: { story: 'Wire onSelect for each command in a real application.' } } }
};
