import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { DialogProvider, useDialog, type DialogOpenOptions } from './dialog-host';
import { Button } from './Button';
import { Input } from './Input';

const meta = {
  title: 'Overlays/DialogProvider',
  component: DialogProvider,
  tags: ['autodocs']
} satisfies Meta<typeof DialogProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

function DialogDemo({
  options,
  label,
  resultLabel = 'Result'
}: {
  options: DialogOpenOptions;
  label: string;
  resultLabel?: string;
}) {
  const dialog = useDialog();
  const [result, setResult] = useState('Nothing opened yet');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'flex-start' }}>
      <Button
        onClick={async () => {
          const value = await dialog.open<string>(options);
          setResult(value ?? 'Dismissed without a value');
        }}
      >
        {label}
      </Button>
      <p role="status" style={{ margin: 0 }}>
        {resultLabel}: {result}
      </p>
    </div>
  );
}

/** The default dialog resolves with the value passed to `close`, or undefined on dismissal. */
export const Default: Story = {
  render: () => (
    <DialogProvider>
      <DialogDemo
        label="Open dialog"
        options={{
          title: 'Publish release',
          content: <p style={{ margin: 0 }}>The current draft will be visible to everyone in the workspace.</p>,
          footer: (api) => (
            <>
              <Button onClick={() => api.close('Published')}>Publish</Button>
              <Button variant="ghost" onClick={() => api.close()}>
                Not now
              </Button>
            </>
          )
        }}
      />
    </DialogProvider>
  )
};

/** Each dialog can pick its own size and scroll behaviour through the open options. */
export const Sizes: Story = {
  render: () => (
    <DialogProvider>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <DialogDemo
          label="Small dialog"
          resultLabel="Small"
          options={{
            title: 'Quick note',
            size: 'sm',
            content: <p style={{ margin: 0 }}>A compact dialog for short messages.</p>,
            footer: (api) => <Button onClick={() => api.close('small')}>Close</Button>
          }}
        />
        <DialogDemo
          label="Large dialog"
          resultLabel="Large"
          options={{
            title: 'Review details',
            size: 'lg',
            content: <p style={{ margin: 0 }}>A wide dialog with room for more content and controls.</p>,
            footer: (api) => <Button onClick={() => api.close('large')}>Close</Button>
          }}
        />
      </div>
    </DialogProvider>
  )
};

/** Content and footer can be functions so the body can settle the promise with user input. */
export const FormFooter: Story = {
  render: () => {
    function RenameDemo() {
      const dialog = useDialog();
      const [name, setName] = useState('Apollo');
      const [result, setResult] = useState('Nothing saved yet');

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'flex-start' }}>
          <Button
            onClick={async () => {
              const saved = await dialog.open<string>({
                title: 'Rename project',
                content: (api) => (
                  <Input
                    value={name}
                    onChange={setName}
                    aria-label="Project name"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') api.close(name);
                    }}
                  />
                ),
                footer: (api) => (
                  <>
                    <Button onClick={() => api.close(name)}>Save</Button>
                    <Button variant="ghost" onClick={() => api.close()}>
                      Cancel
                    </Button>
                  </>
                )
              });
              setResult(saved ? `Saved as ${saved}` : 'Cancelled');
            }}
          >
            Rename project
          </Button>
          <p role="status" style={{ margin: 0 }}>
            {result}
          </p>
        </div>
      );
    }

    return (
      <DialogProvider>
        <RenameDemo />
      </DialogProvider>
    );
  }
};

/** Long content scrolls inside the dialog while the footer stays reachable. */
export const LongContent: Story = {
  render: () => (
    <DialogProvider>
      <DialogDemo
        label="Read terms"
        options={{
          title: 'Service terms',
          size: 'md',
          content: (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <p style={{ margin: 0 }}>
                These terms describe how the workspace stores, shares, and removes project material. They apply to
                every member, guest, and integration that accesses the workspace, including scheduled exports and
                automated reports.
              </p>
              <p style={{ margin: 0 }}>
                Material stays available for as long as the workspace exists. Removing a project hides it from the
                shared library immediately, while revisions remain recoverable for thirty days before permanent
                deletion. Attachments follow the same schedule.
              </p>
              <p style={{ margin: 0 }}>
                Access changes take effect as soon as they are saved. Members who lose access can no longer open
                shared links, and any open sessions end when the page reloads.
              </p>
              <p style={{ margin: 0 }}>
                Questions about these terms can be sent to the workspace owner, who can update them at any time.
                Continued use after an update means the new terms apply.
              </p>
            </div>
          ),
          footer: (api) => (
            <>
              <Button onClick={() => api.close('Accepted')}>Accept</Button>
              <Button variant="ghost" onClick={() => api.close()}>
                Decline
              </Button>
            </>
          )
        }}
      />
    </DialogProvider>
  )
};
