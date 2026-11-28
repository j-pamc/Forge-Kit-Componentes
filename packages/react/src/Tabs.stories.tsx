import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tabs } from './Tabs';

const meta = {
  title: 'Navigation/Tabs',
  component: Tabs,
  tags: ['autodocs'],
  args: {
    defaultValue: 'general',
    items: [
      { id: 'general', label: 'General', content: 'Workspace name and locale.' },
      { id: 'privacy', label: 'Privacy', badge: 3, content: 'Privacy settings.' },
      { id: 'advanced', label: 'Advanced', disabled: true, content: 'Advanced settings.' }
    ]
  }
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Line: Story = {};
export const Pill: Story = { args: { variant: 'pill' } };
export const Enclosed: Story = { args: { variant: 'enclosed' } };
export const Vertical: Story = { args: { orientation: 'vertical' } };
export const ManualActivation: Story = { args: { activation: 'manual' } };
export const KeepMounted: Story = { args: { keepMounted: true } };
export const DisabledItem: Story = {
  args: {
    defaultValue: 'general',
    items: [
      { id: 'general', label: 'General', content: 'Workspace name.' },
      { id: 'billing', label: 'Billing', disabled: true, content: 'Billing is unavailable.' }
    ]
  }
};
export const WithBadge: Story = {
  args: {
    defaultValue: 'activity',
    items: [
      { id: 'details', label: 'Details', content: 'Project details.' },
      { id: 'activity', label: 'Activity', badge: 12, content: 'Recent activity.' }
    ]
  }
};
export const Scrollable: Story = { args: { scrollable: true } };
export const WithTexts: Story = {
  args: { label: 'Project sections', texts: { unsaved: 'Unsaved changes', add: 'Add section' } }
};
// Literal-args document mode for the documentation page (the merged WorkspaceTabs).
export const DocumentMode: Story = {
  args: {
    variant: 'document',
    label: 'Open files',
    items: [
      { id: 'app', label: 'app.tsx', closable: true, dirty: true, content: 'app.tsx' },
      { id: 'index', label: 'index.ts', closable: true, content: 'index.ts' },
      { id: 'styles', label: 'styles.css', closable: true, content: 'styles.css' }
    ]
  }
};
export const Realistic: Story = {
  args: {
    variant: 'document',
    label: 'Open documents',
    defaultValue: 'brief',
    scrollable: true,
    items: [
      { id: 'brief', label: 'Project brief', icon: 'file', closable: true, dirty: true, content: 'Project brief.' },
      { id: 'budget', label: 'Budget.xlsx', icon: 'chart', closable: true, content: 'Budget.' },
      { id: 'archive', label: 'Archive', disabled: true, content: 'Archived documents.' }
    ]
  }
};
/** Editor-style strip: the former WorkspaceTabs, now a Tabs variant. */
export const Document: Story = {
  args: {
    variant: 'document',
    label: 'Open files',
    onAdd: () => {},
    onClose: () => {},
    items: [
      { id: 'app', label: 'app.tsx', closable: true, dirty: true, content: <p>app.tsx</p> },
      { id: 'index', label: 'index.ts', closable: true, content: <p>index.ts</p> },
      { id: 'styles', label: 'styles.css', closable: true, content: <p>styles.css</p> }
    ]
  }
};
export const DocumentReorderable: Story = {
  args: {
    ...Document.args,
    reorderable: true,
    onReorder: () => {}
  }
};
