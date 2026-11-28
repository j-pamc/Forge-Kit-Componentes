import type { Meta, StoryObj } from '@storybook/react-vite';
import { Menu } from './Menu';
import { Button } from './Button';

const meta = {
  title: 'Overlays/Menu',
  component: Menu,
  tags: ['autodocs'],
  args: {
    items: [
      { id: 'rename', label: 'Rename', shortcut: 'R' },
      { id: 'duplicate', label: 'Duplicate', shortcut: 'D' },
      { type: 'separator', id: 'sep-1' },
      { id: 'archive', label: 'Archive' },
      { id: 'delete', label: 'Delete', variant: 'danger', shortcut: 'Del' }
    ],
    label: 'Project actions'
  }
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TriggerBase: Story = {
  args: {
    items: [
      { id: 'edit', label: 'Edit project', shortcut: 'E' },
      { id: 'duplicate', label: 'Duplicate' },
      { type: 'separator', id: 'sep-trigger' },
      { id: 'delete', label: 'Delete project', variant: 'danger' }
    ],
    label: 'Project actions'
  }
};

export const ContextTrigger: Story = {
  args: {
    items: [
      { id: 'copy', label: 'Copy link' },
      { id: 'pin', label: 'Pin to top' },
      { id: 'archive', label: 'Archive', variant: 'danger' }
    ],
    trigger: 'contextmenu',
    children: 'Right-click here (or press Shift+F10) for the context menu.'
  }
};

export const ClickTrigger: Story = {
  args: {
    items: [
      { id: 'edit', label: 'Edit project', shortcut: 'E', onSelect: () => {} },
      { id: 'duplicate', label: 'Duplicate', onSelect: () => {} },
      { type: 'separator', id: 'sep-click' },
      { id: 'delete', label: 'Delete project', variant: 'danger', onSelect: () => {} }
    ],
    label: 'Project actions'
  },
  render: (args) => <Menu {...args} trigger={<Button variant="secondary">Actions</Button>} />
};

export const ContextMenuTrigger: Story = {
  args: {
    items: [
      { id: 'copy', label: 'Copy link', onSelect: () => {} },
      { id: 'pin', label: 'Pin to top', onSelect: () => {} },
      { id: 'archive', label: 'Archive', variant: 'danger', onSelect: () => {} }
    ]
  },
  render: (args) => (
    <Menu {...args} trigger="contextmenu">
      <div style={{ border: '1px solid currentColor', borderRadius: 8, padding: 16 }}>
        Right-click here (or press Shift+F10) for the context menu.
      </div>
    </Menu>
  )
};

export const WithSubmenu: Story = {
  args: {
    items: [
      { id: 'open', label: 'Open', onSelect: () => {} },
      {
        type: 'submenu',
        id: 'share',
        label: 'Share',
        items: [
          { id: 'copy-link', label: 'Copy link', onSelect: () => {} },
          { id: 'send-email', label: 'Send by email', onSelect: () => {} },
          { type: 'separator', id: 'sep-share' },
          { id: 'invite', label: 'Invite teammates', onSelect: () => {} }
        ]
      },
      { id: 'download', label: 'Download', onSelect: () => {} }
    ],
    label: 'File actions'
  }
};

export const CheckboxAndRadio: Story = {
  args: {
    initialFocus: 'last',
    label: 'View options',
    items: [
      { type: 'checkbox', id: 'wrap', label: 'Wrap lines', checked: true, onChange: () => {} },
      { type: 'checkbox', id: 'numbers', label: 'Show line numbers', checked: false, onChange: () => {} },
      { type: 'separator', id: 'sep-density' },
      { type: 'radio', id: 'compact', label: 'Compact rows', checked: false, onChange: () => {} },
      { type: 'radio', id: 'comfortable', label: 'Comfortable rows', checked: true, onChange: () => {} }
    ]
  }
};

export const DisabledAndHiddenItems: Story = {
  args: {
    label: 'Report actions',
    items: [
      { id: 'view', label: 'View report', onSelect: () => {} },
      {
        id: 'export',
        label: 'Export as spreadsheet with every column and calculation included',
        disabled: true
      },
      { id: 'schedule', label: 'Schedule delivery', disabled: () => true },
      { id: 'share', label: 'Share with a teammate', hidden: () => true },
      { id: 'remove', label: 'Remove report', variant: 'danger', onSelect: () => {} }
    ]
  }
};
