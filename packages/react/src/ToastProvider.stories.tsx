import type { Meta, StoryObj } from '@storybook/react-vite';
import { ToastProvider, useToast, type ToastOptions, type ToastVariant } from './Toast';
import { Button } from './Button';

const meta = {
  title: 'Feedback/ToastProvider',
  component: ToastProvider,
  tags: ['autodocs'],
  args: {
    position: 'bottom-right',
    maxVisible: 3
  }
} satisfies Meta<typeof ToastProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

function PushDemo({
  items,
  label
}: {
  items: Array<ToastOptions & { variant: ToastVariant }>;
  label: string;
}) {
  const toast = useToast();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'flex-start' }}>
      <Button
        onClick={() => {
          for (const { variant, ...options } of items) toast.show({ ...options, variant });
        }}
      >
        {label}
      </Button>
      <Button variant="secondary" onClick={() => toast.dismiss()}>
        Dismiss all
      </Button>
    </div>
  );
}

/** The default region sits on the bottom right and shows one toast at a time. */
export const Default: Story = {
  render: (args) => (
    <ToastProvider {...args}>
      <PushDemo
        label="Show success toast"
        items={[{ variant: 'success', title: 'Project saved', description: 'All changes are stored.' }]}
      />
    </ToastProvider>
  )
};

/** The position prop moves the whole region to another corner or edge. */
export const Positioned: Story = {
  args: { position: 'top-center' },
  render: (args) => (
    <ToastProvider {...args}>
      <PushDemo
        label="Show info toast"
        items={[{ variant: 'info', title: 'Sync in progress', description: 'Changes will appear in a moment.' }]}
      />
    </ToastProvider>
  )
};

/** With maxVisible at two, older toasts are dropped as new ones arrive. */
export const LimitedVisible: Story = {
  args: { maxVisible: 2 },
  render: (args) => (
    <ToastProvider {...args}>
      <PushDemo
        label="Show three toasts"
        items={[
          { variant: 'info', title: 'First toast' },
          { variant: 'warning', title: 'Second toast' },
          { variant: 'success', title: 'Third toast' }
        ]}
      />
    </ToastProvider>
  )
};

/** A long description wraps inside the toast without pushing the actions away. */
export const LongText: Story = {
  render: (args) => (
    <ToastProvider {...args}>
      <PushDemo
        label="Show long toast"
        items={[
          {
            variant: 'warning',
            title: 'Scheduled export paused',
            description:
              'The nightly export for this workspace was paused because the destination folder is no longer available. Restore access to the folder, then resume the schedule from the export settings. Reports created during the pause are kept and will be included in the next successful run.',
            duration: 0,
            action: { kind: 'retry', onClick: () => undefined }
          }
        ]}
      />
    </ToastProvider>
  )
};
