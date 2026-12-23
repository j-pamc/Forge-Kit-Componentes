import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Dialog } from './Dialog';
import { Button } from './Button';
import { Input } from './Input';
import { FormField } from './FormField';

const meta = {
  title: 'Overlays/Dialog',
  component: Dialog,
  tags: ['autodocs']
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo({ dirty = false, size = 'md' as 'sm' | 'md' | 'lg' }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('Apollo');
  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit project</Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Edit project"
        size={size}
        dirty={dirty && name !== 'Apollo'}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Save</Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </>
        }
      >
        <FormField label="Project name">
          <Input value={name} onChange={setName} />
        </FormField>
      </Dialog>
    </>
  );
}

export const Default: Story = {
  args: { title: 'Edit project', children: 'Change the project name and save.' }
};
export const Small: Story = { args: { title: 'Rename project', size: 'sm', children: 'Enter a short name.' } };
export const Large: Story = { args: { title: 'Project details', size: 'lg', children: 'Owner, dates and description.' } };
export const Fullscreen: Story = {
  args: { title: 'Project brief', size: 'fullscreen', children: 'The full project brief.' }
};
export const Dirty: Story = {
  args: { title: 'Edit project', dirty: true, children: 'Closing now asks for confirmation.' }
};
export const WithFooter: Story = {
  args: { title: 'Edit project', footer: 'Cancel or save your changes.', children: 'Project name and owner.' }
};
export const ScrollOutside: Story = {
  args: {
    title: 'Release notes',
    scrollBehavior: 'outside',
    children: 'Long release notes scroll with the dialog.'
  }
};
export const SwipeToClose: Story = {
  args: {
    placement: 'end',
    title: 'Filters',
    children: 'Narrow the task list.',
    swipeToClose: true,
    resizable: true,
    persist: 'filters'
  }
};
export const Modal: Story = {
  args: { title: 'Invite member', modal: true, children: 'The page behind is inert.' }
};
export const Realistic: Story = {
  args: {
    title: 'Edit Apollo',
    size: 'lg',
    dirty: true,
    footer: 'Cancel   Save changes',
    children: 'Project name: Apollo. Owner: Maya Chen. Due: 11 December.'
  }
};
// The Drawer mode: placement docks the same dialog to a viewport edge.
export const DrawerMode: Story = {
  args: { placement: 'end', title: 'Filters', children: 'Narrow the task list.' }
};
// The AlertDialog mode: the same frame with role="alertdialog".
export const AlertDialogMode: Story = {
  args: {
    role: 'alertdialog',
    title: 'Delete project?',
    message: 'This cannot be undone.',
    tone: 'danger',
    confirmLabel: 'Delete',
    cancelLabel: 'Cancel'
  }
};
export const Interactive: Story = { render: () => <Demo /> };
export const DirtyPrompt: Story = {
  render: () => <Demo dirty />,
  parameters: {
    docs: {
      description: {
        story: 'Change the name and close: the dirty prompt asks for confirmation first.'
      }
    }
  }
};
export const LargeDemo: Story = { render: () => <Demo size="lg" /> };
