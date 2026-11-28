import type { Meta, StoryObj } from '@storybook/react-vite';
import { ConfirmProvider, useConfirm } from './confirm';
import { Button } from './Button';

const meta = {
  title: 'Overlays/Confirm',
  component: ConfirmProvider,
  tags: ['autodocs']
} satisfies Meta<typeof ConfirmProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  const confirm = useConfirm();
  return (
    <Button
      variant="danger"
      onClick={async () => {
        const ok = await confirm({
          title: 'Delete this project?',
          message: 'This action cannot be undone.',
          confirmLabel: 'Delete',
          tone: 'danger'
        });
        if (ok) window.alert('Deleted');
      }}
    >
      Delete project
    </Button>
  );
}

/** The promise resolves true on confirm and false on cancel or Escape. */
export const PromiseBased: Story = {
  render: () => (
    <ConfirmProvider>
      <Demo />
    </ConfirmProvider>
  )
};
