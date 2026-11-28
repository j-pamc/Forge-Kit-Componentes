/**
 * Spec tests — ShortcutPanel (spec/components/ShortcutPanel.md; contract: src/ShortcutPanel/component.json)
 */
import { useEffect, useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import type { ShortcutEngine, ShortcutRegistration } from '@forgekc/core';
import {
  ForgeKCProvider,
  ShortcutPanel,
  useShortcutEngine,
  type ShortcutPanelProps
} from '../src';

afterEach(cleanup);

const ROWS: ShortcutRegistration[] = [
  { id: 'run', keys: 'Mod+J', scope: 'global', description: 'Run build', run: () => {} },
  { id: 'page.next', keys: 'Mod+U', scope: 'page', run: () => {} },
  { id: 'comp.pick', keys: 'Mod+Shift+Y', scope: 'component', description: 'Pick item', run: () => {} }
];

function Seed({ registrations }: { registrations: ShortcutRegistration[] }) {
  const engine = useShortcutEngine();
  useEffect(() => {
    if (!engine) return;
    const offs = registrations.map((registration) => engine.register(registration));
    return () => offs.forEach((off) => off());
  }, [engine, registrations]);
  return null;
}

type HarnessProps = Omit<ShortcutPanelProps, 'open' | 'onOpenChange'> & {
  registrations?: ShortcutRegistration[];
  dir?: string;
};

function Harness({ registrations = ROWS, dir, ...props }: HarnessProps) {
  const [open, setOpen] = useState(false);
  return (
    <div dir={dir}>
      <button type="button" onClick={() => setOpen(true)}>
        open panel
      </button>
      <Seed registrations={registrations} />
      <ShortcutPanel {...props} open={open} onOpenChange={setOpen} />
    </div>
  );
}

const openPanel = () => fireEvent.click(screen.getByRole('button', { name: 'open panel' }));
const descriptions = () =>
  Array.from(document.querySelectorAll('.fkc-shortcut-panel__description')).map(
    (node) => node.textContent
  );

describe('ShortcutPanel — rows from the engine (rule 1)', () => {
  it('shows descriptions, falls back to the id and renders keys with Kbd', () => {
    render(
      <ForgeKCProvider>
        <Harness />
      </ForgeKCProvider>
    );
    openPanel();

    expect(descriptions()).toEqual(['Run build', 'page.next', 'Pick item']);
    const kbds = document.querySelectorAll('.fkc-kbd');
    expect(kbds.length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText('Ctrl+J').tagName).toBe('KBD');
  });

  it('applies overrides to the rendered keys', () => {
    render(
      <ForgeKCProvider>
        <Harness overrides={{ run: ['Mod+Alt+L'] }} />
      </ForgeKCProvider>
    );
    openPanel();

    expect(screen.getByText('Ctrl+Alt+L')).toBeTruthy();
    expect(screen.queryByText('Ctrl+J')).toBeNull();
  });

  it('shows the empty text with no engine in context', () => {
    render(<ShortcutPanel open onOpenChange={() => {}} />);
    expect(screen.getByText('No shortcuts available')).toBeTruthy();
    expect(document.querySelectorAll('.fkc-shortcut-panel__row')).toHaveLength(0);
  });
});

describe('ShortcutPanel — dialog, search and announcements (rule 2)', () => {
  it('renders inside Dialog with the title as accessible name and Escape closes it', () => {
    const onOpenChange = vi.fn();
    render(<ShortcutPanel open onOpenChange={onOpenChange} />);

    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeTruthy();
    fireEvent.keyDown(document.querySelector('dialog')!, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('filters by description, id and keys and announces the result count politely', () => {
    render(
      <ForgeKCProvider>
        <Harness />
      </ForgeKCProvider>
    );
    openPanel();

    const search = screen.getByRole('searchbox', { name: 'Search shortcuts' });
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('3 shortcuts');

    fireEvent.change(search, { target: { value: 'pick' } });
    expect(descriptions()).toEqual(['Pick item']);
    expect(status.textContent).toBe('1 shortcuts');

    fireEvent.change(search, { target: { value: 'page.next' } });
    expect(descriptions()).toEqual(['page.next']);

    fireEvent.change(search, { target: { value: 'Shift+Y' } });
    expect(descriptions()).toEqual(['Pick item']);

    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(screen.getByText('No shortcuts available')).toBeTruthy();
    expect(status.textContent).toBe('0 shortcuts');
  });

  it('uses the library Input with a search icon and a clear button', () => {
    render(
      <ForgeKCProvider>
        <Harness />
      </ForgeKCProvider>
    );
    openPanel();

    const search = screen.getByRole('searchbox', { name: 'Search shortcuts' }) as HTMLInputElement;
    const input = search.closest('.fkc-shortcut-panel__search')!;
    expect(input.querySelector('.fkc-input__prefix')).toBeTruthy();

    fireEvent.change(search, { target: { value: 'pick' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(search.value).toBe('');
    expect(descriptions()).toHaveLength(3);
  });

  it('clears the query with Escape before closing the dialog', () => {
    render(
      <ForgeKCProvider>
        <Harness />
      </ForgeKCProvider>
    );
    openPanel();

    const dialog = screen.getByRole('dialog');
    const search = screen.getByRole('searchbox', { name: 'Search shortcuts' }) as HTMLInputElement;
    fireEvent.change(search, { target: { value: 'pick' } });
    fireEvent.keyDown(search, { key: 'Escape' });
    expect(search.value).toBe('');
    expect(dialog.hasAttribute('open')).toBe(true);

    fireEvent.keyDown(search, { key: 'Escape' });
    expect(dialog.hasAttribute('open')).toBe(false);
  });

  it('hides the search field when searchable is false', () => {
    render(
      <ForgeKCProvider>
        <Harness searchable={false} />
      </ForgeKCProvider>
    );
    openPanel();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('uses the title, empty and control text props', () => {
    render(
      <ShortcutPanel
        open
        onOpenChange={() => {}}
        title="Keys"
        texts={{ empty: 'Nothing registered', search: 'Find keys' }}
      />
    );
    expect(screen.getByRole('dialog', { name: 'Keys' })).toBeTruthy();
    expect(screen.getByRole('searchbox', { name: 'Find keys' })).toBeTruthy();
    expect(screen.getByText('Nothing registered')).toBeTruthy();
  });
});

describe('ShortcutPanel — scope groups (rule 3)', () => {
  it('shows one heading per scope with rows underneath', () => {
    render(
      <ForgeKCProvider>
        <Harness />
      </ForgeKCProvider>
    );
    openPanel();

    expect(screen.getByRole('heading', { name: 'Global' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Page' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Component' })).toBeTruthy();
  });

  it('hides groups without a match', () => {
    render(
      <ForgeKCProvider>
        <Harness />
      </ForgeKCProvider>
    );
    openPanel();

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Run build' } });
    expect(screen.getByRole('heading', { name: 'Global' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Page' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Component' })).toBeNull();
  });

  it('renders a single list without headings for groupBy none', () => {
    render(
      <ForgeKCProvider>
        <Harness groupBy="none" />
      </ForgeKCProvider>
    );
    openPanel();

    expect(screen.queryByRole('heading', { name: 'Global' })).toBeNull();
    expect(descriptions()).toEqual(['Run build', 'page.next', 'Pick item']);
  });
});

describe('ShortcutPanel — remap (rules 4 and 5)', () => {
  it('records, shows and confirms the next chord through onRemap', () => {
    const onRemap = vi.fn();
    render(
      <ForgeKCProvider>
        <Harness onRemap={onRemap} />
      </ForgeKCProvider>
    );
    openPanel();

    fireEvent.click(screen.getAllByRole('button', { name: 'Change' })[0]!);
    expect(screen.getByText('Press the new keys')).toBeTruthy();
    expect(document.querySelector('.fkc-shortcut-panel__row[data-fkc-recording]')).toBeTruthy();

    const dialog = screen.getByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'k', ctrlKey: true });
    expect(screen.getByText('Ctrl+K')).toBeTruthy();

    fireEvent.keyDown(dialog, { key: 'Enter' });
    expect(onRemap).toHaveBeenCalledWith('run', ['Mod+K']);
    expect(screen.queryByText('Press the new keys')).toBeNull();
  });

  it('Escape cancels the recording without closing the dialog or calling onRemap', () => {
    const onRemap = vi.fn();
    render(
      <ForgeKCProvider>
        <Harness onRemap={onRemap} />
      </ForgeKCProvider>
    );
    openPanel();

    fireEvent.click(screen.getAllByRole('button', { name: 'Change' })[0]!);
    const dialog = screen.getByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'K' });
    fireEvent.keyDown(dialog, { key: 'Escape' });

    expect(onRemap).not.toHaveBeenCalled();
    expect(screen.queryByText('Press the new keys')).toBeNull();
    expect(dialog.hasAttribute('open')).toBe(true);
  });

  it('shows the conflict text and does not apply a chord used by another row', () => {
    const onRemap = vi.fn();
    render(
      <ForgeKCProvider>
        <Harness onRemap={onRemap} />
      </ForgeKCProvider>
    );
    openPanel();

    fireEvent.click(screen.getAllByRole('button', { name: 'Change' })[0]!);
    const dialog = screen.getByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'u', ctrlKey: true });
    fireEvent.keyDown(dialog, { key: 'Enter' });

    expect(onRemap).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe('This shortcut is already in use');
  });

  it('never mutates the engine: the app owns persistence through onRemap', () => {
    let engine: ShortcutEngine | null = null;
    function Probe() {
      engine = useShortcutEngine();
      return null;
    }
    const onRemap = vi.fn();
    render(
      <ForgeKCProvider>
        <Probe />
        <Harness onRemap={onRemap} />
      </ForgeKCProvider>
    );
    openPanel();

    const before = engine!.list().find((row) => row.id === 'run')!.keys;
    fireEvent.click(screen.getAllByRole('button', { name: 'Change' })[0]!);
    const dialog = screen.getByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'k', ctrlKey: true });
    fireEvent.keyDown(dialog, { key: 'Enter' });

    expect(onRemap).toHaveBeenCalledTimes(1);
    expect(engine!.list().find((row) => row.id === 'run')!.keys).toEqual(before);
  });
});

describe('ShortcutPanel — layout (rule 6)', () => {
  it('scrolls the list inside the dialog and works under dir=rtl', () => {
    render(
      <ForgeKCProvider>
        <Harness dir="rtl" />
      </ForgeKCProvider>
    );
    openPanel();

    const dialog = screen.getByRole('dialog');
    const list = dialog.querySelector('.fkc-shortcut-panel__list');
    expect(list).toBeTruthy();
    expect(dialog.contains(list)).toBe(true);
    expect(screen.getByText('Run build').closest('[dir="rtl"]')).toBeTruthy();
  });
});

describe('ShortcutPanel — audit fixes', () => {
  it('has no result-count live region when searching is off', () => {
    render(<Harness searchable={false} />);
    openPanel();
    expect(document.querySelector('.fkc-shortcut-panel__status')).toBeNull();
  });
});

describe('ShortcutPanel — customization contract', () => {
  const config = { components: { defaults: { ShortcutPanel: { searchable: false } } } };

  it('applies config.components.defaults.ShortcutPanel and lets a direct prop win', () => {
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <ShortcutPanel open onOpenChange={() => {}} />
      </ForgeKCProvider>
    );
    expect(screen.queryByRole('searchbox')).toBeNull();
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <ShortcutPanel open onOpenChange={() => {}} searchable />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('searchbox', { name: 'Search shortcuts' })).toBeTruthy();
  });

  it('puts classNames.status on the status part', () => {
    render(
      <ShortcutPanel
        open
        onOpenChange={() => {}}
        classNames={{ status: 'my-status' }}
      />
    );
    const status = screen.getByRole('status');
    expect(status.className).toContain('my-status');
    expect(status.className).toContain('fkc-shortcut-panel__status');
  });

  it('unstyled drops the base class but keeps consumer className, data-* and ARIA', () => {
    render(
      <ShortcutPanel
        open
        onOpenChange={() => {}}
        unstyled
        className="app-panel"
        aria-label="root label"
        data-testid="panel-root"
      />
    );
    const root = screen.getByTestId('panel-root');
    expect(root.className).toBe('app-panel');
    expect(root.getAttribute('aria-label')).toBe('root label');
    expect(root.getAttribute('data-testid')).toBe('panel-root');
  });

  it('puts style on the root element', () => {
    render(
      <ShortcutPanel
        open
        onOpenChange={() => {}}
        style={{ marginTop: 4 }}
        data-testid="panel-root"
      />
    );
    const root = screen.getByTestId('panel-root') as HTMLElement;
    expect(root.style.marginTop).toBe('4px');
  });
});
