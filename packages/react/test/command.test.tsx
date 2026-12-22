/**
 * Spec tests — Command (spec/components/Command.md; contract: src/Command/component.json)
 */
import { useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ForgeKCProvider, Command, type CommandItem } from '../src';

afterEach(cleanup);

const css = () =>
  readFileSync(
    path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'command.css'),
    'utf8'
  );

const rule = (selector: string) => {
  const source = css();
  const start = source.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return source.slice(start, source.indexOf('}', start));
};

const isOpen = () => Boolean(document.querySelector('dialog')?.hasAttribute('open'));

const COMMANDS: CommandItem[] = [
  { id: 'new', label: 'New project', group: 'Project', keywords: ['create'], onSelect: () => {} },
  { id: 'open', label: 'Open settings', group: 'App', keywords: ['preferences'], onSelect: () => {} }
];

const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });
const keyOn = (element: Element, key: string) => fireEvent.keyDown(element, { key });

const options = () => within(screen.getByRole('listbox')).queryAllByRole('option');
const optionLabels = () =>
  options().map((option) => option.querySelector('.fkc-command__optionlabel')?.textContent);

describe('Command — render and aria (spec sections 2, 5)', () => {
  it('renders the Dialog with a combobox, a labelled grouped listbox and an active descendant', () => {
    render(<Command defaultOpen label="Command palette" commands={COMMANDS} />);

    expect(isOpen()).toBe(true);
    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeTruthy();

    const field = screen.getByRole('combobox', { name: 'Command palette' }) as HTMLInputElement;
    expect(field.getAttribute('placeholder')).toBe('Search commands…');
    expect(field.tagName).toBe('INPUT');
    expect(field.className).toContain('fkc-command__search');
    expect(field.getAttribute('aria-autocomplete')).toBe('list');
    expect(field.getAttribute('aria-expanded')).toBe('true');

    const list = screen.getByRole('listbox', { name: 'Command palette' });
    expect(list.id).toBe(field.getAttribute('aria-controls'));
    expect(within(list).getByRole('group', { name: 'Project' })).toBeTruthy();
    expect(within(list).getByRole('group', { name: 'App' })).toBeTruthy();

    const first = options()[0]!;
    expect(first.id).toBe(field.getAttribute('aria-activedescendant'));
    expect(first.getAttribute('aria-selected')).toBe('true');
    expect(first.className).toContain('fkc-command__option');
  });

  it('renders each command shortcut with Kbd', () => {
    render(
      <Command
        defaultOpen
        commands={[
          { id: 'palette', label: 'Open settings', shortcut: ['Mod', 'Shift', 'P'], onSelect: () => {} }
        ]}
      />
    );

    const kbd = screen.getByText('Ctrl+Shift+P');
    expect(kbd.tagName).toBe('KBD');
    expect(kbd.className).toContain('fkc-kbd');
    expect(kbd.closest('.fkc-command__shortcut')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows the registry empty text in a polite live region when nothing matches', () => {
    render(<Command defaultOpen commands={[]} />);

    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('No commands found');
    expect(status.closest('.fkc-command__empty')).toBeTruthy();
  });
});

describe('Command — filtering and keyboard (spec rule 2)', () => {
  it('filters by label and keywords, case-insensitively', () => {
    render(<Command defaultOpen commands={COMMANDS} />);
    const field = screen.getByRole('combobox');

    type(field, 'PROJ');
    expect(optionLabels()).toEqual(['New project']);

    type(field, 'create');
    expect(optionLabels()).toEqual(['New project']);

    type(field, 'zzz');
    expect(optionLabels()).toEqual([]);

    type(field, 'preferences');
    expect(optionLabels()).toEqual(['Open settings']);
  });

  it('puts the best fuzzy matches first', () => {
    render(
      <Command
        defaultOpen
        commands={[
          { id: 'copy', label: 'Copy link', onSelect: () => {} },
          { id: 'open', label: 'Open settings', onSelect: () => {} }
        ]}
      />
    );

    type(screen.getByRole('combobox'), 'op');
    expect(optionLabels()).toEqual(['Open settings', 'Copy link']);
  });

  it('matches commands without requiring accents', () => {
    render(
      <Command
        defaultOpen
        commands={[
          { id: 'settings', label: 'Configuração', onSelect: () => {} },
          { id: 'copy', label: 'Copy link', onSelect: () => {} }
        ]}
      />
    );

    type(screen.getByRole('combobox'), 'configuracao');
    expect(optionLabels()).toEqual(['Configuração']);
  });

  it('moves the active command with ArrowDown, ArrowUp, Home and End', () => {
    render(<Command defaultOpen commands={COMMANDS} />);
    const field = screen.getByRole('combobox');

    keyOn(field, 'ArrowDown');
    expect(field.getAttribute('aria-activedescendant')).toBe(options()[1]!.id);
    keyOn(field, 'ArrowDown');
    expect(field.getAttribute('aria-activedescendant')).toBe(options()[0]!.id);
    keyOn(field, 'ArrowUp');
    expect(field.getAttribute('aria-activedescendant')).toBe(options()[1]!.id);
    keyOn(field, 'Home');
    expect(field.getAttribute('aria-activedescendant')).toBe(options()[0]!.id);
    keyOn(field, 'End');
    expect(field.getAttribute('aria-activedescendant')).toBe(options()[options().length - 1]!.id);
  });

  it('Enter runs the active command and closes the palette', () => {
    const onSelect = vi.fn();
    render(
      <Command defaultOpen commands={[{ id: 'open', label: 'Open settings', onSelect }]} />
    );

    keyOn(screen.getByRole('combobox'), 'Enter');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(isOpen()).toBe(false);
  });

  it('does not run a disabled command', () => {
    const onSelect = vi.fn();
    render(
      <Command
        defaultOpen
        commands={[{ id: 'open', label: 'Open settings', disabled: true, onSelect }]}
      />
    );

    keyOn(screen.getByRole('combobox'), 'Enter');
    expect(onSelect).not.toHaveBeenCalled();
    expect(isOpen()).toBe(true);
    expect(options()[0]!.getAttribute('aria-disabled')).toBe('true');
  });

  it('Escape closes the palette', () => {
    render(<Command defaultOpen commands={COMMANDS} />);
    keyOn(screen.getByRole('combobox'), 'Escape');
    expect(isOpen()).toBe(false);
  });

  it('uses the library Input with a search icon and a clear button', () => {
    render(<Command defaultOpen label="Actions" commands={COMMANDS} />);
    const field = screen.getByRole('combobox', { name: 'Actions' }) as HTMLInputElement;
    expect(field.closest('.fkc-command__search-root')).toBeTruthy();
    expect(field.closest('.fkc-command__search-root')!.querySelector('.fkc-command__search-icon')).toBeTruthy();

    type(field, 'PROJ');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(field.value).toBe('');
    expect(optionLabels()).toHaveLength(COMMANDS.length);
  });

  it('clears a non-empty query with Escape before closing the palette', () => {
    render(<Command defaultOpen commands={COMMANDS} />);
    const field = screen.getByRole('combobox') as HTMLInputElement;

    type(field, 'PROJ');
    keyOn(field, 'Escape');
    expect(field.value).toBe('');
    expect(isOpen()).toBe(true);

    keyOn(field, 'Escape');
    expect(isOpen()).toBe(false);
  });
});

describe('Command — shortcut (spec rule 3)', () => {
  it('toggles from anywhere through the provider shortcut engine', () => {
    render(
      <ForgeKCProvider>
        <Command commands={COMMANDS} />
      </ForgeKCProvider>
    );

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(isOpen()).toBe(true);

    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'k', ctrlKey: true });
    expect(isOpen()).toBe(false);
  });

  it('does not toggle when focus is in an editable field that is not the palette input', () => {
    render(
      <ForgeKCProvider>
        <input aria-label="Other field" />
        <Command commands={COMMANDS} />
      </ForgeKCProvider>
    );

    const other = screen.getByLabelText('Other field');
    other.focus();
    fireEvent.keyDown(other, { key: 'k', ctrlKey: true });
    expect(isOpen()).toBe(false);
  });

  it('falls back to a window listener when no provider is present', () => {
    render(<Command commands={COMMANDS} />);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(isOpen()).toBe(true);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(isOpen()).toBe(false);
  });
});

describe('Command — focus return (spec rule 4)', () => {
  it('returns focus to the opener when the palette closes', () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open palette
          </button>
          <Command open={open} onOpenChange={setOpen} commands={COMMANDS} />
        </>
      );
    }

    render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Open palette' });
    trigger.focus();
    fireEvent.click(trigger);

    expect(isOpen()).toBe(true);
    keyOn(screen.getByRole('combobox'), 'Escape');

    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });
});

describe('Command — pointer and scrolling defects', () => {
  it('scrolls the active command into view when keyboard movement changes it', () => {
    const scrollIntoView = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      render(<Command defaultOpen commands={COMMANDS} />);
      scrollIntoView.mockClear();
      keyOn(screen.getByRole('combobox'), 'ArrowDown');

      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView.mock.instances[0]).toBe(options()[1]);
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('keeps the highlight off a disabled command on hover', () => {
    render(
      <Command
        defaultOpen
        commands={[
          { id: 'enabled', label: 'Enabled command', onSelect: () => {} },
          { id: 'blocked', label: 'Blocked command', disabled: true, onSelect: () => {} }
        ]}
      />
    );

    fireEvent.mouseEnter(options()[1]!);

    expect(options()[0]!.getAttribute('aria-selected')).toBe('true');
    expect(options()[1]!.getAttribute('aria-selected')).toBe('false');
    expect(screen.getByRole('combobox').getAttribute('aria-activedescendant')).toBe(options()[0]!.id);
  });

  it('lets text in a command label be selected and leaves the search field mousedown untouched', () => {
    render(<Command defaultOpen commands={COMMANDS} />);
    const field = screen.getByRole('combobox');

    expect(fireEvent.mouseDown(field)).toBe(true);

    const label = options()[0]!.querySelector('.fkc-command__optionlabel')!;
    expect(fireEvent.mouseDown(label)).toBe(true);
  });
});

describe('Command — shortcut typed in the palette field', () => {
  it('types a bare single-key binding instead of closing the palette', () => {
    render(<Command defaultOpen shortcut="k" commands={COMMANDS} />);

    keyOn(screen.getByRole('combobox'), 'k');

    expect(isOpen()).toBe(true);
  });
});

describe('Command — style risks', () => {
  it('keeps the active command visible in forced-colors mode', () => {
    const source = css();
    const start = source.indexOf('@media (forced-colors: active)');
    expect(start).toBeGreaterThanOrEqual(0);

    const forced = source.slice(start);
    expect(forced).toContain('.fkc-command__option[aria-selected="true"]');
    expect(forced).toContain('background: Highlight;');
    expect(forced).toContain('color: HighlightText;');
  });

  it('truncates a long group heading instead of overflowing the palette', () => {
    const grouplabel = rule('.fkc-command__grouplabel');

    expect(grouplabel).toContain('overflow: hidden');
    expect(grouplabel).toContain('text-overflow: ellipsis');
    expect(grouplabel).toContain('white-space: nowrap');
  });

  it('uses a token for the search field border width', () => {
    expect(rule('.fkc-command__search-wrap')).toContain('var(--fkc-stroke-1) solid');
  });

  it('caps the list height with dvh on mobile', () => {
    expect(rule('.fkc-command__list')).toContain('60dvh');
  });
});

describe('Command — audit BG4', () => {
  it('names the search field from label, not from the placeholder', () => {
    render(
      <Command defaultOpen label="Actions" placeholder="Find an action" commands={COMMANDS} />
    );
    const field = screen.getByRole('combobox', { name: 'Actions' });
    expect(field.getAttribute('placeholder')).toBe('Find an action');
    expect(field.getAttribute('aria-label')).toBe('Actions');
  });

  it('re-clamps the active index when the filtered list shrinks and grows again', () => {
    const commands: CommandItem[] = [
      { id: 'alpha', label: 'Alpha one', onSelect: () => {} },
      { id: 'beta', label: 'Beta two', onSelect: () => {} },
      { id: 'gamma', label: 'Gamma three', onSelect: () => {} }
    ];
    const { rerender } = render(<Command defaultOpen commands={commands} />);
    const field = screen.getByRole('combobox');
    keyOn(field, 'ArrowDown');
    keyOn(field, 'ArrowDown');
    expect(options()[2]!.getAttribute('aria-selected')).toBe('true');

    rerender(<Command defaultOpen commands={commands.slice(0, 1)} />);
    expect(options()).toHaveLength(1);
    expect(options()[0]!.getAttribute('aria-selected')).toBe('true');

    rerender(<Command defaultOpen commands={commands} />);
    expect(options()).toHaveLength(3);
    expect(options()[0]!.getAttribute('aria-selected')).toBe('true');
    expect(field.getAttribute('aria-activedescendant')).toBe(options()[0]!.id);
  });
});

describe('Command — customization contract', () => {
  it('applies config.components.defaults.Command and lets a direct prop win', () => {
    const config = { components: { defaults: { Command: { defaultOpen: true } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Command commands={COMMANDS} />
      </ForgeKCProvider>
    );
    expect(isOpen()).toBe(true);
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Command defaultOpen={false} commands={COMMANDS} />
      </ForgeKCProvider>
    );
    expect(isOpen()).toBe(false);
  });

  it('puts classNames.list on the listbox part', () => {
    render(<Command defaultOpen commands={COMMANDS} classNames={{ list: 'my-list' }} />);
    const list = screen.getByRole('listbox');
    expect(list.className).toContain('my-list');
    expect(list.className).toContain('fkc-command__list');
  });

  it('unstyled drops the base class but keeps consumer className, data-* and ARIA', () => {
    render(
      <Command
        defaultOpen
        commands={COMMANDS}
        unstyled
        className="app-command"
        aria-label="root label"
        data-testid="command-root"
      />
    );
    const root = screen.getByTestId('command-root');
    expect(root.className).toBe('app-command');
    expect(root.getAttribute('aria-label')).toBe('root label');
    expect(root.getAttribute('data-testid')).toBe('command-root');
  });

  it('puts style on the root element', () => {
    render(
      <Command defaultOpen commands={COMMANDS} style={{ marginTop: 4 }} data-testid="command-root" />
    );
    const root = screen.getByTestId('command-root') as HTMLElement;
    expect(root.style.marginTop).toBe('4px');
  });
});
