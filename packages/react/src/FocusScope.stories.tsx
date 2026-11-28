import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { FocusScope, type FocusScopeProps } from './FocusScope';
import { Button } from './Button';
import { Input } from './Input';
import { FormField } from './FormField';

const meta = {
  title: 'Utilities/FocusScope',
  component: FocusScope,
  tags: ['autodocs'],
  args: {
    autoFocus: true,
    restoreFocus: true,
    trap: false
  },
  argTypes: {
    autoFocus: { control: 'boolean' },
    restoreFocus: { control: 'boolean' },
    trap: { control: 'boolean' }
  }
} satisfies Meta<typeof FocusScope>;

export default meta;
type Story = StoryObj<typeof meta>;

type SurfaceProps = Pick<FocusScopeProps, 'autoFocus' | 'restoreFocus' | 'trap'>;

function EditableSurface({ autoFocus = true, restoreFocus = true, trap = false }: SurfaceProps) {
  const [open, setOpen] = useState(true);
  const [name, setName] = useState('Orion');

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <Button onClick={() => setOpen((value) => !value)}>
          {open ? 'Close panel' : 'Open panel'}
        </Button>
        <Button variant="ghost">Outside action</Button>
      </div>
      {open && (
        <FocusScope
          autoFocus={autoFocus}
          restoreFocus={restoreFocus}
          trap={trap}
          style={{ display: 'grid', gap: '0.75rem' }}
        >
          <FormField label="Project name">
            <Input value={name} onChange={setName} />
          </FormField>
          <FormField label="Owner">
            <Input defaultValue="Ada" />
          </FormField>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Button>Save</Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </FocusScope>
      )}
      <p style={{ margin: 0 }}>
        The panel takes focus on mount and hands it back to the trigger when it closes.
      </p>
      <p style={{ margin: 0 }}>Draft name: {name}</p>
    </div>
  );
}

export const Default: Story = {
  render: (args) => <EditableSurface {...args} />,
  parameters: {
    docs: {
      description: {
        story:
          'Focus moves to the first field inside the panel. Closing it returns focus to the button that opened it.'
      }
    }
  }
};

export const TrapFocus: Story = {
  args: { trap: true },
  render: (args) => <EditableSurface {...args} />,
  parameters: {
    docs: {
      description: {
        story:
          'With the light trap on, Tab and Shift+Tab cycle through the panel instead of leaving it.'
      }
    }
  }
};

function InitialFocusDemo() {
  const keepRef = useRef<HTMLButtonElement>(null);
  const [generation, setGeneration] = useState(0);

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <Button onClick={() => setGeneration((value) => value + 1)}>Mount the scope again</Button>
      <FocusScope
        key={generation}
        initialFocus={keepRef.current}
        style={{ display: 'flex', gap: '0.5rem' }}
      >
        <Button variant="ghost">Discard draft</Button>
        <Button ref={keepRef}>Keep draft</Button>
      </FocusScope>
      <p style={{ margin: 0 }}>
        The first mount starts on the first action. Mounting the scope again starts on the button
        passed as `initialFocus`.
      </p>
    </div>
  );
}

export const CustomInitialFocus: Story = {
  render: () => <InitialFocusDemo />,
  parameters: {
    docs: {
      description: {
        story:
          'Use `initialFocus` to start on a specific action instead of the first tabbable element.'
      }
    }
  }
};

export const EmptyScope: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <FocusScope style={{ display: 'grid', gap: '0.5rem' }}>
        <p style={{ margin: 0 }}>There is nothing to act on yet.</p>
        <Button disabled>Save changes</Button>
      </FocusScope>
      <p style={{ margin: 0 }}>
        When nothing inside is tabbable, the scope keeps the container itself as the focus stop.
      </p>
    </div>
  )
};
