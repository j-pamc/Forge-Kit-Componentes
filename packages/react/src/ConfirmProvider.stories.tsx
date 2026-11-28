import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ConfirmProvider, useConfirm, type ConfirmOptions } from './confirm';
import { Button } from './Button';

const meta = {
  title: 'Overlays/ConfirmProvider',
  component: ConfirmProvider,
  tags: ['autodocs']
} satisfies Meta<typeof ConfirmProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

function ConfirmDemo({ options, label }: { options: ConfirmOptions; label: string }) {
  const confirm = useConfirm();
  const [result, setResult] = useState('No answer yet');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'flex-start' }}>
      <Button
        variant={options.tone === 'danger' ? 'danger' : 'primary'}
        onClick={async () => {
          const ok = await confirm(options);
          setResult(ok ? 'Confirmed' : 'Cancelled');
        }}
      >
        {label}
      </Button>
      <p role="status" style={{ margin: 0 }}>
        Last result: {result}
      </p>
    </div>
  );
}

/** The default confirmation resolves to true on confirm and false on cancel or Escape. */
export const Default: Story = {
  render: () => (
    <ConfirmProvider>
      <ConfirmDemo
        label="Rename workspace"
        options={{
          title: 'Rename this workspace?',
          message: 'Members will see the new name immediately.',
          confirmLabel: 'Rename'
        }}
      />
    </ConfirmProvider>
  )
};

/** The danger tone marks the action and its confirm button as destructive. */
export const Destructive: Story = {
  render: () => (
    <ConfirmProvider>
      <ConfirmDemo
        label="Delete project"
        options={{
          title: 'Delete this project?',
          message: 'This action cannot be undone.',
          confirmLabel: 'Delete',
          cancelLabel: 'Keep project',
          tone: 'danger'
        }}
      />
    </ConfirmProvider>
  )
};

/** A long message wraps inside the dialog without hiding the actions. */
export const LongMessage: Story = {
  render: () => (
    <ConfirmProvider>
      <ConfirmDemo
        label="Archive all reports"
        options={{
          title: 'Archive every report in this workspace?',
          message:
            'Archiving removes all reports from the shared library, revokes access for every collaborator, and stops the scheduled exports that currently run every morning. Archived reports stay recoverable for thirty days, after which they are permanently deleted along with their attachments and revision history.',
          confirmLabel: 'Archive everything',
          cancelLabel: 'Leave as is',
          tone: 'danger'
        }}
      />
    </ConfirmProvider>
  )
};

/** Without a provider the hook stays safe: it logs in development and resolves false. */
export const WithoutProvider: Story = {
  render: () => (
    <ConfirmDemo
      label="Confirm without provider"
      options={{
        title: 'Nothing will open',
        message: 'The promise resolves to false when no ConfirmProvider is mounted.'
      }}
    />
  )
};
