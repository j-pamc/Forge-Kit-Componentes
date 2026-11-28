import type { Meta, StoryObj } from '@storybook/react-vite';
import { ContextMenu } from './ContextMenu';

const meta = {
  title: 'Overlays/ContextMenu',
  component: ContextMenu,
  tags: ['autodocs'],
  args: {
    label: 'Card actions',
    children: 'Right-click this card, or focus it and press Shift+F10, to open its actions.',
    items: [
      { id: 'open', label: 'Open project', shortcut: 'O' },
      { id: 'copy', label: 'Copy link', shortcut: 'C' },
      { type: 'separator', id: 'sep' },
      { id: 'archive', label: 'Archive project', variant: 'danger' }
    ]
  }
} satisfies Meta<typeof ContextMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default menu; use it for actions that belong to a specific area. */
export const OnACard: Story = {
  parameters: { docs: { description: { story: 'Attach a context menu to the area the actions describe.' } } }
};

/** Disabled menu; use it when the area has no available actions yet. */
export const Disabled: Story = {
  args: { disabled: true },
  parameters: { docs: { description: { story: 'Disable the trigger until the item can be acted on.' } } }
};

/** Top placement; use it when the trigger sits near the bottom of the viewport. */
export const TopPlacement: Story = {
  args: { placement: 'top-start' },
  parameters: { docs: { description: { story: 'Flip the menu above the pointer near a viewport edge.' } } }
};

/** Toggles; use checkbox and radio entries for view settings. */
export const WithToggles: Story = {
  args: {
    items: [
      { type: 'checkbox', id: 'compact', label: 'Compact rows', checked: true },
      {
        type: 'radio',
        id: 'list',
        label: 'List view',
        checked: true
      },
      { type: 'radio', id: 'grid', label: 'Grid view', checked: false },
      { type: 'separator', id: 'sep' },
      { id: 'reset', label: 'Reset view' }
    ]
  },
  parameters: { docs: { description: { story: 'Use checks and radios for settings that persist.' } } }
};

/** Disabled entry; use it to explain an unavailable action without hiding it. */
export const DisabledItem: Story = {
  args: {
    items: [
      { id: 'edit', label: 'Edit deal' },
      { id: 'approve', label: 'Approve deal', disabled: true },
      { id: 'details', label: 'View details' }
    ]
  },
  parameters: { docs: { description: { story: 'Keep an unavailable action visible but disabled.' } } }
};

/** Keyboard shortcuts; use them for frequent actions on power-user screens. */
export const Shortcuts: Story = {
  args: {
    items: [
      { id: 'new', label: 'New deal', shortcut: 'Mod+N' },
      { id: 'search', label: 'Search deals', shortcut: 'Mod+K' },
      { type: 'separator', id: 'sep' },
      { id: 'delete', label: 'Delete deal', variant: 'danger', shortcut: 'Del' }
    ]
  },
  parameters: { docs: { description: { story: 'Show a shortcut only when it is actually available.' } } }
};

/** Open menu; use it to document the surface without waiting for a right-click. */
export const Open: Story = {
  args: { defaultOpen: true },
  parameters: { docs: { description: { story: 'Open the menu up front when documenting its contents.' } } }
};

/** CRM deal card with grouped actions, shortcuts and a destructive entry. */
export const Realistic: Story = {
  args: {
    label: 'Deal actions',
    placement: 'bottom-start',
    children: 'Deal: Acme renewal — right-click for actions.',
    items: [
      { id: 'open', label: 'Open deal', shortcut: 'O' },
      { id: 'duplicate', label: 'Duplicate deal', shortcut: 'D' },
      { type: 'submenu', id: 'move', label: 'Move to stage', items: [
        { id: 'qualify', label: 'Qualified' },
        { id: 'proposal', label: 'Proposal' },
        { id: 'closed', label: 'Closed won' }
      ] },
      { type: 'separator', id: 'sep' },
      { type: 'checkbox', id: 'watch', label: 'Watch deal', checked: true },
      { type: 'separator', id: 'sep2' },
      { id: 'archive', label: 'Archive deal', variant: 'danger' }
    ]
  },
  parameters: { docs: { description: { story: 'Use this configuration for actions on a CRM deal card.' } } }
};
