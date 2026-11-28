import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { AlertDialog } from './AlertDialog';
import { Button } from './Button';

const meta = {
  title: 'Overlays/AlertDialog',
  component: AlertDialog,
  tags: ['autodocs'],
  args: { message: 'Archived projects stay readable but cannot be edited.' }
} satisfies Meta<typeof AlertDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo({ tone = 'default' as 'default' | 'danger' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Archive project…</Button>
      <AlertDialog
        open={open}
        onOpenChange={setOpen}
        title="Archive this project?"
        message="Archived projects stay readable but cannot be edited."
        confirmLabel="Archive"
        tone={tone}
        onConfirm={() => setOpen(false)}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}

export const Default: Story = {
  args: { title: 'Archive this project?', confirmLabel: 'Archive' }
};
export const Danger: Story = {
  args: {
    tone: 'danger',
    title: 'Delete Apollo?',
    message: 'The project and its tasks will be removed.',
    confirmLabel: 'Delete'
  }
};
export const CustomLabels: Story = {
  args: {
    title: 'Remove member?',
    message: 'Maya Chen will lose access to the workspace.',
    confirmLabel: 'Remove',
    cancelLabel: 'Keep member'
  }
};
export const Small: Story = { args: { size: 'sm', title: 'Discard draft?', message: 'Your edits will be lost.' } };
export const Large: Story = {
  args: { size: 'lg', title: 'Delete workspace?', message: 'All projects in the workspace will be removed.' }
};
export const WithTexts: Story = {
  args: {
    title: 'Delete project?',
    texts: { error: 'Could not delete Apollo. Try again.' }
  }
};
export const WithAccessibleName: Story = {
  args: { 'aria-label': 'Confirm project deletion', message: 'This cannot be undone.' }
};
export const Realistic: Story = {
  args: {
    title: 'Delete Apollo?',
    message: '12 tasks and 3 documents will be deleted. This cannot be undone.',
    confirmLabel: 'Delete project',
    cancelLabel: 'Keep project',
    tone: 'danger',
    size: 'md'
  }
};
export const Interactive: Story = { render: () => <Demo /> };
export const DangerInteractive: Story = { render: () => <Demo tone="danger" /> };
