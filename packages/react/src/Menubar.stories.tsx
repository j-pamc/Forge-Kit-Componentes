import type { Meta, StoryObj } from '@storybook/react-vite';
import { Menubar } from './Menubar';

const meta = {
  title: 'Components/Menubar',
  component: Menubar,
  tags: ['autodocs'],
  args: {
    label: 'Application',
    menus: [
      {
        id: 'file',
        label: 'File',
        items: [
          { id: 'new', label: 'New project' },
          { id: 'open', label: 'Open project' },
          { type: 'separator', id: 'sep' },
          { id: 'exit', label: 'Exit' }
        ]
      },
      {
        id: 'edit',
        label: 'Edit',
        items: [
          { id: 'undo', label: 'Undo' },
          { id: 'redo', label: 'Redo' }
        ]
      },
      {
        id: 'view',
        label: 'View',
        items: [{ id: 'zoom', label: 'Zoom' }]
      }
    ]
  }
} satisfies Meta<typeof Menubar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Medium size; use the default bar for a full desktop application. */
export const Medium: Story = {
  parameters: { docs: { description: { story: 'Use the default size in a desktop application header.' } } }
};

/** Small size; use it in dense toolbars. */
export const Small: Story = {
  args: { size: 'sm' },
  parameters: { docs: { description: { story: 'Use a small bar when vertical space is limited.' } } }
};

/** Vertical bar; use it for a side rail that opens menus beside triggers. */
export const Vertical: Story = {
  args: { orientation: 'vertical' },
  parameters: { docs: { description: { story: 'Use vertical orientation in a side rail.' } } }
};

/** Shortcuts; use them for actions that power users repeat. */
export const WithShortcuts: Story = {
  args: {
    menus: [
      {
        id: 'file',
        label: 'File',
        items: [
          { id: 'new', label: 'New', shortcut: ['Ctrl', 'N'] },
          { id: 'open', label: 'Open', shortcut: 'Ctrl+O' }
        ]
      },
      {
        id: 'edit',
        label: 'Edit',
        items: [{ id: 'undo', label: 'Undo', shortcut: ['Ctrl', 'Z'] }]
      }
    ]
  },
  parameters: { docs: { description: { story: 'Show a shortcut beside each frequent menu action.' } } }
};

/** Disabled item; use it for an action blocked by the current selection. */
export const WithDisabledItem: Story = {
  args: {
    menus: [
      {
        id: 'file',
        label: 'File',
        items: [
          { id: 'new', label: 'New' },
          { id: 'open', label: 'Open', disabled: true }
        ]
      },
      {
        id: 'edit',
        label: 'Edit',
        items: [{ id: 'undo', label: 'Undo' }]
      }
    ]
  },
  parameters: { docs: { description: { story: 'Keep unavailable actions visible but disabled.' } } }
};

/** Danger item; use a destructive variant with a confirmation step. */
export const DangerItem: Story = {
  args: {
    menus: [
      {
        id: 'project',
        label: 'Project',
        items: [
          { id: 'open', label: 'Open project' },
          { type: 'separator', id: 'sep' },
          { id: 'delete', label: 'Delete project', variant: 'danger' }
        ]
      }
    ]
  },
  parameters: { docs: { description: { story: 'Separate destructive actions from routine ones.' } } }
};

/** Settings; use checks and radios for view options in a menu. */
export const WithToggles: Story = {
  args: {
    menus: [
      {
        id: 'view',
        label: 'View',
        items: [
          { type: 'checkbox', id: 'sidebar', label: 'Show sidebar', checked: true },
          { type: 'separator', id: 'sep' },
          { type: 'radio', id: 'comfortable', label: 'Comfortable', checked: true },
          { type: 'radio', id: 'compact', label: 'Compact', checked: false }
        ]
      }
    ]
  },
  parameters: { docs: { description: { story: 'Use toggles when a menu changes persistent view settings.' } } }
};

/** CRM application bar with file, edit and view groups, shortcuts and a disabled action. */
export const Realistic: Story = {
  args: {
    label: 'CRM application',
    size: 'md',
    orientation: 'horizontal',
    menus: [
      {
        id: 'file',
        label: 'File',
        items: [
          { id: 'new-deal', label: 'New deal', shortcut: ['Mod', 'N'] },
          { id: 'new-contact', label: 'New contact', shortcut: ['Mod', 'C'] },
          { type: 'separator', id: 'sep1' },
          { id: 'import', label: 'Import contacts', disabled: true }
        ]
      },
      {
        id: 'edit',
        label: 'Edit',
        items: [
          { id: 'undo', label: 'Undo', shortcut: ['Mod', 'Z'] },
          { id: 'redo', label: 'Redo', shortcut: ['Mod', 'Shift', 'Z'] }
        ]
      },
      {
        id: 'view',
        label: 'View',
        items: [
          {
            type: 'submenu',
            id: 'layout',
            label: 'Layout',
            items: [
              { id: 'pipeline', label: 'Pipeline' },
              { id: 'table', label: 'Table' }
            ]
          },
          { type: 'checkbox', id: 'compact', label: 'Compact rows', checked: false }
        ]
      },
      {
        id: 'account',
        label: 'Account',
        items: [
          { id: 'settings', label: 'Settings' },
          { type: 'separator', id: 'sep2' },
          { id: 'signout', label: 'Sign out', variant: 'danger' }
        ]
      }
    ]
  },
  parameters: { docs: { description: { story: 'Use this configuration for a CRM desktop application bar.' } } }
};
