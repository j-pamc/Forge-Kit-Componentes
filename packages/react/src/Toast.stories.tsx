import type { Meta, StoryObj } from '@storybook/react-vite';
import { ToastProvider, useToast } from './Toast';
import { Button } from './Button';

const meta = {
  title: 'Feedback/Toast',
  component: ToastProvider,
  tags: ['autodocs'],
  args: { position: 'bottom-right', maxVisible: 3, regionLabel: 'Notifications' },
  render: (args) => (
    <ToastProvider {...args}>
      <Demo />
    </ToastProvider>
  )
} satisfies Meta<typeof ToastProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  const toast = useToast();
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <Button onClick={() => toast.success({ title: 'Project saved', description: 'All changes are stored.' })}>
        Success
      </Button>
      <Button variant="danger" onClick={() => toast.error('Could not reach the server')}>
        Error
      </Button>
      <Button variant="secondary" onClick={() => toast.loading('Uploading…')}>
        Loading
      </Button>
    </div>
  );
}

function ActionDemo() {
  const toast = useToast();
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <Button
        onClick={() =>
          toast.success({
            title: 'Project deleted',
            description: 'Apollo was moved to trash.',
            action: { kind: 'undo', onClick: () => toast.info('Project restored') }
          })
        }
      >
        Success with undo
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast.error({
            title: 'Export failed',
            action: { kind: 'retry', label: 'Retry export', onClick: () => toast.info('Retrying…') }
          })
        }
      >
        Error with retry
      </Button>
    </div>
  );
}

export const Default: Story = {};
export const TopRight: Story = { args: { position: 'top-right' } };
export const TopCenter: Story = { args: { position: 'top-center' } };
export const BottomLeft: Story = { args: { position: 'bottom-left' } };
export const MaxVisible: Story = { args: { maxVisible: 2 } };
export const WithGap: Story = { args: { gap: 12 } };
export const RegionLabel: Story = { args: { regionLabel: 'Save confirmations' } };
export const Realistic: Story = {
  args: { position: 'top-right', maxVisible: 3, gap: 8, regionLabel: 'Project notifications' }
};
export const SuccessWithUndo: Story = {
  render: (args) => (
    <ToastProvider {...args}>
      <ActionDemo />
    </ToastProvider>
  )
};
export const Playground: Story = {};
