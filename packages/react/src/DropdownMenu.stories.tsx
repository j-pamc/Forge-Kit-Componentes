import type { Meta, StoryObj } from '@storybook/react-vite';
import { DropdownMenu } from './DropdownMenu';

const meta = {
  title: 'Overlays/DropdownMenu',
  component: DropdownMenu,
  tags: ['autodocs'],
  args: {
    label: 'Project actions',
    trigger: { type: 'button', props: {}, key: null },
    items: [
      { id: 'edit', label: 'Edit project', shortcut: 'E' },
      { id: 'duplicate', label: 'Duplicate', shortcut: 'D' },
      { type: 'separator', id: 'sep' },
      { id: 'delete', label: 'Delete project', variant: 'danger' }
    ]
  }
} satisfies Meta<typeof DropdownMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default actions; use a menu when a row has more actions than fit inline. */
export const Actions: Story = {
  parameters: { docs: { description: { story: 'Use a dropdown for secondary actions on a row.' } } }
};

/** Disabled entry; use it for an action blocked by permissions. */
export const DisabledItem: Story = {
  args: {
    items: [
      { id: 'edit', label: 'Edit project' },
      { id: 'publish', label: 'Publish project', disabled: true },
      { id: 'duplicate', label: 'Duplicate project' }
    ]
  },
  parameters: { docs: { description: { story: 'Keep permission-blocked actions visible but disabled.' } } }
};

/** Danger entry; use a destructive variant with a confirmation step. */
export const DangerItem: Story = {
  args: {
    items: [
      { id: 'open', label: 'Open project' },
      { type: 'separator', id: 'sep' },
      { id: 'delete', label: 'Delete project', variant: 'danger' }
    ]
  },
  parameters: { docs: { description: { story: 'Separate a destructive action from routine ones.' } } }
};

/** Submenu; use it to group related actions without crowding the menu. */
export const WithSubmenu: Story = {
  args: {
    items: [
      { id: 'edit', label: 'Edit' },
      {
        type: 'submenu',
        id: 'share',
        label: 'Share',
        items: [
          { id: 'copy', label: 'Copy link' },
          { id: 'email', label: 'Email invitation' }
        ]
      },
      { type: 'separator', id: 'sep' },
      { id: 'archive', label: 'Archive' }
    ]
  },
  parameters: { docs: { description: { story: 'Use a submenu for a second level of related actions.' } } }
};

/** Checkboxes and radios; use them for display settings in a menu. */
export const WithCheckboxAndRadio: Story = {
  args: {
    items: [
      { type: 'checkbox', id: 'wrap', label: 'Wrap lines', checked: true },
      { type: 'separator', id: 'sep' },
      { type: 'radio', id: 'small', label: 'Small', checked: false },
      { type: 'radio', id: 'large', label: 'Large', checked: true }
    ]
  },
  parameters: { docs: { description: { story: 'Use checks and radios when the menu changes a setting.' } } }
};

/** Top placement; use it for triggers near the bottom of the viewport. */
export const TopPlacement: Story = {
  args: { placement: 'top-end' },
  parameters: { docs: { description: { story: 'Flip the menu above a trigger near the viewport edge.' } } }
};

/** Open menu; use it to document the surface without clicking the trigger. */
export const Open: Story = {
  args: { defaultOpen: true },
  parameters: { docs: { description: { story: 'Open the menu up front when documenting its entries.' } } }
};

/** CRM project row with grouped actions, shortcuts, a submenu and a destructive entry. */
export const Realistic: Story = {
  args: {
    label: 'Project row actions',
    placement: 'bottom-end',
    items: [
      { id: 'open', label: 'Open project', shortcut: 'O' },
      { id: 'rename', label: 'Rename', shortcut: 'R' },
      {
        type: 'submenu',
        id: 'assign',
        label: 'Assign owner',
        items: [
          { id: 'ana', label: 'Ana Silva' },
          { id: 'bruno', label: 'Bruno Costa' },
          { id: 'carla', label: 'Carla Dias' }
        ]
      },
      { type: 'separator', id: 'sep' },
      { type: 'checkbox', id: 'watch', label: 'Watch project', checked: true },
      { type: 'separator', id: 'sep2' },
      { id: 'archive', label: 'Archive project', variant: 'danger' }
    ]
  },
  parameters: { docs: { description: { story: 'Use this configuration for actions on a CRM project row.' } } }
};
