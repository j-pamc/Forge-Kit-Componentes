import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import { Button } from './Button';

const meta = {
  title: 'Feedback/ErrorBoundary',
  component: ErrorBoundary,
  tags: ['autodocs']
} satisfies Meta<typeof ErrorBoundary>;

export default meta;
type Story = StoryObj<typeof meta>;

function Boom(): never {
  throw new Error('Simulated render failure');
}

function Demo() {
  const [crash, setCrash] = useState(false);
  return (
    <>
      <Button onClick={() => setCrash(true)}>Simulate crash</Button>
      <ErrorBoundary resetKeys={[crash]}>{crash ? <Boom /> : <p>Healthy content.</p>}</ErrorBoundary>
    </>
  );
}

/** Healthy children render as-is; no fallback is visible. */
export const Default: Story = { args: { children: 'Account overview is ready.' } };

/** A node fallback replaces the broken subtree with a plain message. */
export const WithFallback: Story = {
  args: {
    children: 'Account overview is ready.',
    fallback: 'This section could not be loaded.'
  }
};

/** Overrides for the default Retry / Reload texts. */
export const WithTexts: Story = {
  args: {
    children: 'Deal pipeline is ready.',
    texts: { title: 'Something went wrong', retry: 'Try again', reload: 'Reload Apollo CRM' }
  }
};

/** A change in one of the keys resets an errored boundary automatically. */
export const WithResetKeys: Story = {
  args: { children: 'Contact list is ready.', resetKeys: ['acct-42', 'en'] }
};

/** The library classes can be dropped without losing the default fallback. */
export const Unstyled: Story = {
  args: { children: 'Reports are ready.', unstyled: true }
};

/** Nothing inside the boundary yet. */
export const Empty: Story = { args: { children: '' } };

/** A CRM account panel with a custom message, texts and a reset key. */
export const Realistic: Story = {
  args: {
    children: 'Acme Corporation: 12 contacts, 4 open deals.',
    fallback: 'We could not load the account overview. Your other work is unaffected.',
    texts: { title: 'Account overview unavailable', retry: 'Try again', reload: 'Reload the page' },
    resetKeys: ['acct-42']
  }
};

/** Click the button to throw and recover: the interactive Storybook demo. */
export const DefaultFallback: Story = { render: () => <Demo /> };

/** A function fallback receives the error and a reset callback. */
export const CustomFallback: Story = {
  render: () => (
    <ErrorBoundary fallback={(error, reset) => (
      <div>
        <p>{error.message}</p>
        <Button onClick={reset}>Try again</Button>
      </div>
    )}>
      <Boom />
    </ErrorBoundary>
  )
};
