/**
 * Spec tests — Combobox (spec/components/Combobox.md; contract: src/Combobox/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ForgeKCProvider, Combobox, FormField, type ComboboxProps } from '../src';

afterEach(() => {
  cleanup();
  vi.useRealTimers(); // safety net for tests that borrow fake timers
});

const css = () =>
  [
    readFileSync(
      path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'select.css'),
      'utf8'
    ),
    readFileSync(
      path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'chip.css'),
      'utf8'
    )
  ].join('\n');

const rule = (selector: string) => {
  const source = css();
  const start = source.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return source.slice(start, source.indexOf('}', start));
};

const OPTIONS = [
  { value: 'basic', label: 'Basic plan' },
  { value: 'pro', label: 'Pro plan' },
  { value: 'team', label: 'Team plan', disabled: true },
  { value: 'ent', label: 'Enterprise plan' }
];

const type = (el: HTMLInputElement, text: string) =>
  fireEvent.change(el, { target: { value: text } });

const keyOn = (el: Element, key: string) => fireEvent.keyDown(el, { key });

const openList = () => screen.queryByRole('listbox');
const optionNames = () =>
  screen.queryByRole('listbox')
    ? within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent)
    : null;

const activeLabel = (field: HTMLElement) => {
  const id = field.getAttribute('aria-activedescendant');
  expect(id).toBeTruthy();
  return document.getElementById(id!)?.textContent;
};

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('Combobox — rendering and aria (spec sections 2, 5)', () => {
  it('renders an input with role=combobox, aria-autocomplete=list and a label association', () => {
    render(<Combobox label="Search" options={OPTIONS} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    expect(field.tagName).toBe('INPUT');
    expect(field.className).toContain('fkc-combobox__field');
    expect(field.getAttribute('role')).toBe('combobox');
    expect(field.getAttribute('aria-autocomplete')).toBe('list');
    expect(field.getAttribute('aria-expanded')).toBe('false');
    expect(field.hasAttribute('aria-controls')).toBe(false);
    expect(openList()).toBeNull();
    expect(document.querySelector('.fkc-combobox')!.getAttribute('data-fkc-size')).toBe('md');
  });

  it('hint and error are wired via aria-describedby; invalid on root', () => {
    render(<Combobox label="Search" options={OPTIONS} hint="Type to search" error="Required" />);
    const field = screen.getByLabelText('Search');
    const ids = field.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain(screen.getByText('Type to search').id);
    expect(ids).toContain(screen.getByText('Required').id);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-combobox')!.hasAttribute('data-fkc-invalid')).toBe(true);
  });

  it('FormField clone forwards id/describedby/invalid to the input (labelable control)', () => {
    render(
      <FormField label="Query" error="Required">
        <Combobox options={OPTIONS} />
      </FormField>
    );
    const field = screen.getByLabelText('Query') as HTMLInputElement;
    expect(field.tagName).toBe('INPUT');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    const ids = field.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain(screen.getByText('Required').id);
  });
});

describe('Combobox — error boolean and errorMessage', () => {
  it('error={true} marks the field invalid without a message element', () => {
    render(<Combobox label="Search" options={OPTIONS} error={true} />);
    const field = screen.getByLabelText('Search');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-combobox')!.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(document.querySelector('.fkc-combobox__error')).toBeNull();
    expect(field.hasAttribute('aria-describedby')).toBe(false);
  });

  it('errorMessage alone marks the field invalid, shows the message and links it', () => {
    render(<Combobox label="Search" options={OPTIONS} errorMessage="Pick a plan" />);
    const field = screen.getByLabelText('Search');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    const message = screen.getByText('Pick a plan');
    expect(message.className).toContain('fkc-combobox__error');
    expect(field.getAttribute('aria-describedby')!.split(' ')).toContain(message.id);
  });

  it('error as a string keeps showing it as the message', () => {
    render(<Combobox label="Search" options={OPTIONS} error="Required" />);
    const field = screen.getByLabelText('Search');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    const message = screen.getByText('Required');
    expect(message.className).toContain('fkc-combobox__error');
    expect(field.getAttribute('aria-describedby')!.split(' ')).toContain(message.id);
  });

  it('errorMessage wins over a string error', () => {
    render(<Combobox label="Search" options={OPTIONS} error="Required" errorMessage="Pick a plan" />);
    expect(screen.getByText('Pick a plan')).toBeTruthy();
    expect(screen.queryByText('Required')).toBeNull();
  });

  it('error={false} without a message is not invalid', () => {
    render(<Combobox label="Search" options={OPTIONS} error={false} />);
    const field = screen.getByLabelText('Search');
    expect(field.hasAttribute('aria-invalid')).toBe(false);
    expect(document.querySelector('.fkc-combobox')!.hasAttribute('data-fkc-invalid')).toBe(false);
    expect(document.querySelector('.fkc-combobox__error')).toBeNull();
  });
});

describe('Combobox — filtering and highlighting (spec rules 1, 10)', () => {
  it('local filter: case-insensitive substring, typing opens the list', () => {
    render(<Combobox label="Search" options={OPTIONS} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'pro');
    expect(optionNames()).toEqual(['Pro plan']);
    expect(field.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('.fkc-combobox')!.hasAttribute('data-fkc-open')).toBe(true);
  });

  it('empty text shows all options; highlight wraps the first match', () => {
    render(<Combobox label="Search" options={OPTIONS} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'plan');
    const mark = document.querySelector('.fkc-combobox__mark');
    expect(mark).toBeTruthy();
    expect(mark!.tagName).toBe('MARK');
    expect(mark!.textContent!.toLowerCase()).toBe('plan');
    expect(optionNames()).toHaveLength(4); // all contain "plan"
  });

  it('highlightMatch=false and renderOption replace the default markup', () => {
    const { unmount } = render(<Combobox label="A" options={OPTIONS} highlightMatch={false} />);
    type(screen.getByLabelText('A') as HTMLInputElement, 'plan');
    expect(document.querySelector('.fkc-combobox__mark')).toBeNull();
    unmount();

    render(
      <Combobox
        label="B"
        options={OPTIONS}
        renderOption={(o) => <span data-custom="1">{o.value}</span>}
      />
    );
    type(screen.getByLabelText('B') as HTMLInputElement, 'plan');
    expect(document.querySelector('[data-custom="1"]')).toBeTruthy();
    expect(document.querySelector('.fkc-combobox__mark')).toBeNull();
  });

  it('disabled options render with aria-disabled and data-fkc-state', () => {
    render(<Combobox label="Search" options={OPTIONS} />);
    type(screen.getByLabelText('Search') as HTMLInputElement, 'plan');
    const list = screen.getByRole('listbox');
    const team = within(list).getByRole('option', { name: 'Team plan' });
    expect(team.getAttribute('aria-disabled')).toBe('true');
    expect(team.getAttribute('data-fkc-state')).toBe('disabled');
  });
});

describe('Combobox — minChars, opening and navigation (spec rules 2-4)', () => {
  it('minChars gates both typing and ArrowDown', () => {
    render(<Combobox label="Search" options={OPTIONS} minChars={4} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'pro');
    expect(openList()).toBeNull();
    keyOn(field, 'ArrowDown');
    expect(openList()).toBeNull();
    type(field, 'pro plan');
    expect(openList()).toBeTruthy();
  });

  it('ArrowDown opens and the exact label match becomes active', () => {
    render(<Combobox label="Search" options={OPTIONS} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'Pro plan');
    // typing already opened it; close first to prove ArrowDown opens too
    keyOn(field, 'Escape');
    expect(openList()).toBeNull();
    keyOn(field, 'ArrowDown');
    expect(openList()).toBeTruthy();
    expect(activeLabel(field)).toBe('Pro plan');
    expect(document.activeElement).toBe(field); // focus stays in the input
  });

  it('initial active falls back to the first enabled option', () => {
    render(<Combobox label="Search" options={OPTIONS} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'plan');
    expect(activeLabel(field)).toBe('Basic plan');
  });

  it('arrows move with wrap and skip disabled; Home/End are NOT handled (text cursor)', () => {
    render(<Combobox label="Search" options={OPTIONS} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'plan');
    keyOn(field, 'ArrowDown');
    expect(activeLabel(field)).toBe('Pro plan');
    keyOn(field, 'ArrowDown');
    expect(activeLabel(field)).toBe('Enterprise plan'); // Team plan skipped
    keyOn(field, 'ArrowDown');
    expect(activeLabel(field)).toBe('Basic plan'); // wrap
    const home = new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true });
    field.dispatchEvent(home);
    expect(home.defaultPrevented).toBe(false); // left to the text cursor
  });
});

describe('Combobox — selecting (spec rules 5-6)', () => {
  it('Enter selects: onChange(label) + onSelect, closes, focus kept', () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    render(<Combobox label="Search" options={OPTIONS} onChange={onChange} onSelect={onSelect} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    field.focus();
    type(field, 'plan');
    keyOn(field, 'ArrowDown'); // Pro plan
    keyOn(field, 'Enter');
    expect(onChange).toHaveBeenCalledWith('Pro plan');
    expect(onSelect).toHaveBeenCalledWith({ value: 'pro', label: 'Pro plan' });
    expect(openList()).toBeNull();
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe('Pro plan'); // uncontrolled text follows
  });

  it('allowCustomValue: Enter with no match closes keeping the free text', () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    render(
      <Combobox label="Search" options={OPTIONS} allowCustomValue onChange={onChange} onSelect={onSelect} />
    );
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'zzz');
    expect(openList()).toBeTruthy(); // open with empty result
    keyOn(field, 'Enter');
    expect(openList()).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
    expect(field.value).toBe('zzz');
  });

  it('without allowCustomValue, Enter with no match is a no-op', () => {
    const onSelect = vi.fn();
    render(<Combobox label="Search" options={OPTIONS} onSelect={onSelect} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'zzz');
    keyOn(field, 'Enter');
    expect(openList()).toBeTruthy(); // still open
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('Escape: first closes the list, second clears the text (spec sequence)', () => {
    const onChange = vi.fn();
    render(<Combobox label="Search" options={OPTIONS} onChange={onChange} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'pro');
    expect(openList()).toBeTruthy();
    keyOn(field, 'Escape'); // 1: closes (LayerStack)
    expect(openList()).toBeNull();
    expect(onChange).not.toHaveBeenCalledWith('');
    keyOn(field, 'Escape'); // 2: clears
    expect(onChange).toHaveBeenCalledWith('');
    expect(field.value).toBe('');
  });

  it('outside click closes via the layer stack', () => {
    render(
      <div>
        <Combobox label="Search" options={OPTIONS} />
        <button>Outside</button>
      </div>
    );
    type(screen.getByLabelText('Search') as HTMLInputElement, 'plan');
    expect(openList()).toBeTruthy();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }));
    expect(openList()).toBeNull();
  });
});

describe('Combobox — remote source with debounce and stale cancellation (spec rules 1, 7)', () => {
  it('debounces onSearch, shows busy, and discards stale results', async () => {
    vi.useFakeTimers();
    const first = deferred<Array<{ value: string; label: string }>>();
    const second = deferred<Array<{ value: string; label: string }>>();
    const onSearch = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

    render(<Combobox label="Search" onSearch={onSearch} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;

    type(field, 'a');
    act(() => vi.advanceTimersByTime(300));
    expect(onSearch).toHaveBeenCalledWith('a');
    expect(field.getAttribute('aria-busy')).toBe('true');
    const listWhileBusy = screen.getByRole('listbox');
    expect(listWhileBusy.getAttribute('data-fkc-state')).toBe('loading');
    expect(screen.getByText('Loading…').className).toContain('fkc-combobox__loading');
    expect(screen.queryByText('No matches')).toBeNull(); // no empty message while busy

    type(field, 'ab');
    act(() => vi.advanceTimersByTime(300));
    expect(onSearch).toHaveBeenCalledWith('ab');

    // latest resolves first…
    second.resolve([{ value: 'b', label: 'Beta' }]);
    await act(async () => {
      await Promise.resolve();
    });
    expect(optionNames()).toEqual(['Beta']);
    expect(field.getAttribute('aria-busy')).toBe('false');

    // …stale result arrives late and must be discarded
    first.resolve([{ value: 'a', label: 'Alpha' }]);
    await act(async () => {
      await Promise.resolve();
    });
    expect(optionNames()).toEqual(['Beta']);
    vi.useRealTimers();
  });

  it('a rejected onSearch shows the search-error state (not "No matches"), a new query clears it', async () => {
    vi.useFakeTimers();
    const onSearch = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce([]);
    render(<Combobox label="Search" onSearch={onSearch} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'a');
    act(() => vi.advanceTimersByTime(300));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByRole('alert').textContent).toBe('Could not load results');
    expect(screen.queryByText('No matches')).toBeNull();
    type(field, 'ab');
    act(() => vi.advanceTimersByTime(300));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('No matches')).toBeTruthy();
    vi.useRealTimers();
  });

  it('IME composition: Enter and arrows belong to the IME and do not pick options', () => {
    const onSelect = vi.fn();
    render(<Combobox label="Search" options={OPTIONS} onSelect={onSelect} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'p');
    fireEvent.keyDown(field, { key: 'Enter', keyCode: 229, isComposing: true });
    fireEvent.keyDown(field, { key: 'ArrowDown', isComposing: true });
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('onSearch is the only source when provided (local options ignored)', async () => {
    vi.useFakeTimers();
    const search = deferred<Array<{ value: string; label: string }>>();
    render(<Combobox label="Search" options={OPTIONS} onSearch={() => search.promise} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'plan'); // would match locally, but remote mode rules
    act(() => vi.advanceTimersByTime(300));
    expect(screen.queryByText('Basic plan')).toBeNull(); // local options never rendered
    search.resolve([{ value: 'x', label: 'FromServer' }]);
    await act(async () => {
      await Promise.resolve();
    });
    expect(optionNames()).toEqual(['FromServer']);
    vi.useRealTimers();
  });
});

describe('Combobox — empty, clear and controlled (spec rules 8, 9, 11)', () => {
  it('idle + no matches → the combobox.empty text (context overrides)', () => {
    const { unmount } = render(<Combobox label="Search" options={OPTIONS} />);
    type(screen.getByLabelText('Search') as HTMLInputElement, 'zzz');
    expect(screen.getByText('No matches').className).toContain('fkc-combobox__empty');
    unmount();

    render(
      <ForgeKCProvider texts={{ 'combobox.empty': 'Nothing found' }}>
        <Combobox label="Search" options={OPTIONS} />
      </ForgeKCProvider>
    );
    type(screen.getByLabelText('Search') as HTMLInputElement, 'zzz');
    expect(screen.getByText('Nothing found')).toBeTruthy();
  });

  it('clearable: clear button (combobox.clear) empties the text and keeps focus', () => {
    const onChange = vi.fn();
    render(<Combobox label="Search" options={OPTIONS} clearable onChange={onChange} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'pro');
    const clear = screen.getByRole('button', { name: 'Clear' });
    fireEvent.click(clear);
    expect(onChange).toHaveBeenLastCalledWith('');
    expect(document.activeElement).toBe(field);
    expect(openList()).toBeNull();
  });

  it('controlled: value and open follow the props; onOpenChange reports transitions', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Combobox label="Search" options={OPTIONS} value="" open={false} onChange={() => {}} onOpenChange={onOpenChange} />
    );
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'plan'); // typing requests open
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(openList()).toBeNull(); // controlled: parent decides

    rerender(
      <Combobox label="Search" options={OPTIONS} value="plan" open onChange={() => {}} onOpenChange={onOpenChange} />
    );
    expect(openList()).toBeTruthy();
    expect(field.value).toBe('plan');
  });

  it('disabled: field disabled and root flagged', () => {
    render(<Combobox label="Search" options={OPTIONS} disabled />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    expect(field.disabled).toBe(true);
    expect(document.querySelector('.fkc-combobox')!.hasAttribute('data-fkc-disabled')).toBe(true);
  });

  it('multiple: toggles values, keeps the list open and renders removable chips', () => {
    const onValuesChange = vi.fn();
    const { container } = render(
      <Combobox label="Reviewers" options={OPTIONS} multiple onValuesChange={onValuesChange} />
    );
    const field = screen.getByLabelText('Reviewers') as HTMLInputElement;

    keyOn(field, 'ArrowDown');
    expect(openList()!.getAttribute('aria-multiselectable')).toBe('true');
    fireEvent.click(screen.getByRole('option', { name: 'Basic plan' }));

    expect(onValuesChange).toHaveBeenLastCalledWith(['basic']);
    expect(openList()).toBeTruthy();
    expect(container.querySelector('.fkc-combobox__chip-label')!.textContent).toBe('Basic plan');

    fireEvent.click(screen.getByRole('button', { name: 'Remove Basic plan' }));
    expect(onValuesChange).toHaveBeenLastCalledWith([]);
    expect(container.querySelector('.fkc-combobox__chip')).toBeNull();
  });

  it('multiple: Backspace removes the last chip when the text is empty', () => {
    const onValuesChange = vi.fn();
    render(
      <Combobox
        label="Reviewers"
        options={OPTIONS}
        multiple
        defaultValues={['basic', 'pro']}
        onValuesChange={onValuesChange}
      />
    );
    const field = screen.getByLabelText('Reviewers') as HTMLInputElement;
    keyOn(field, 'Backspace');
    expect(onValuesChange).toHaveBeenLastCalledWith(['basic']);
  });
});

describe('Combobox — review regressions', () => {
  it('runs a consumer onKeyDown and onBlur in addition to the internal handling', () => {
    const onKeyDown = vi.fn();
    const onBlur = vi.fn();
    const handlers = { onKeyDown, onBlur } as unknown as ComboboxProps;
    render(<Combobox label="Search" options={OPTIONS} {...handlers} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;

    field.focus();
    keyOn(field, 'ArrowDown');
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(openList()).toBeTruthy(); // the internal keyboard handling still ran

    fireEvent.blur(field);
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(openList()).toBeNull(); // the internal blur still closes the list
  });

  it('single mode: aria-selected marks the chosen value, not the highlighted row', () => {
    render(<Combobox label="Search" options={OPTIONS} />);
    const field = screen.getByLabelText('Search') as HTMLInputElement;
    type(field, 'plan');
    const list = screen.getByRole('listbox');
    const highlighted = within(list).getByRole('option', { name: 'Basic plan' });
    expect(highlighted.getAttribute('data-fkc-state')).toBe('active');
    expect(highlighted.getAttribute('aria-selected')).toBe('false'); // a highlight is not a selection

    keyOn(field, 'ArrowDown'); // highlight moves to Pro plan
    expect(within(list).getByRole('option', { name: 'Pro plan' }).getAttribute('aria-selected')).toBe(
      'false'
    );

    type(field, 'Pro plan'); // the text now names a value
    const chosen = within(list).getByRole('option', { name: 'Pro plan' });
    expect(chosen.getAttribute('aria-selected')).toBe('true');
  });

  it('multiple remote: a chip keeps the label from the search results instead of the raw value', async () => {
    vi.useFakeTimers();
    const { container } = render(
      <Combobox
        label="Reviewers"
        multiple
        onSearch={() => Promise.resolve([{ value: 'beta', label: 'Beta' }])}
      />
    );
    const field = screen.getByLabelText('Reviewers') as HTMLInputElement;
    type(field, 'be');
    act(() => vi.advanceTimersByTime(300));
    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.click(screen.getByRole('option', { name: 'Beta' }));
    expect(container.querySelector('.fkc-combobox__chip-label')!.textContent).toBe('Beta');
  });

  it('multiple: a pick clears the text and closes the list when the empty query is below minChars', () => {
    render(<Combobox label="Reviewers" options={OPTIONS} multiple minChars={2} />);
    const field = screen.getByLabelText('Reviewers') as HTMLInputElement;
    type(field, 'ba');
    expect(openList()).toBeTruthy();

    fireEvent.click(screen.getByRole('option', { name: 'Basic plan' }));
    expect(field.value).toBe('');
    expect(openList()).toBeNull();
  });

  it('applies the foreground token and uses tokens instead of literal paddings', () => {
    expect(rule('.fkc-select')).toContain('color: var(--fkc-select-fg);');
    expect(rule('.fkc-chip')).toContain('padding-inline: var(--fkc-chip-padding-x);');
    expect(rule('.fkc-select__mark')).toContain('padding-inline: var(--fkc-stroke-1);');
  });

  it('lets the field shrink so chips can wrap in a narrow container', () => {
    const field = rule('.fkc-select__field');
    expect(field).toContain('min-inline-size: 0;');
    expect(field).not.toContain('6ch');
  });

  it('keeps the list inside its container and wraps long option labels outside a virtual list', () => {
    const list = rule('.fkc-select__list');
    expect(list).toContain('min-inline-size: 0;');
    expect(list).toContain('max-inline-size: 100%;');
    expect(list).not.toContain('8rem');
    expect(list).not.toContain('100vw');
    expect(rule('.fkc-select__option')).toContain('overflow-wrap: anywhere;');
  });

  it('restores the focus ring and the active/mark colours in forced-colors mode', () => {
    const source = css();
    const start = source.indexOf('@media (forced-colors: active)');
    expect(start).toBeGreaterThanOrEqual(0);
    const forced = source.slice(start);
    expect(forced).toContain('.fkc-select__wrap:focus-within');
    expect(forced).toContain('outline: var(--fkc-stroke-2) solid Highlight;');
    expect(forced).toContain('.fkc-select__option[data-fkc-state="active"]');
    expect(forced).toContain('.fkc-select__mark');
    expect(forced).toContain('background: Highlight;');
  });
});

describe('Combobox — customization contract', () => {
  it('applies props from components.defaults.Combobox and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Combobox: { size: 'lg' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Combobox label="Search" options={OPTIONS} />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-combobox')!.getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Combobox label="Search" options={OPTIONS} size="sm" />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-combobox')!.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.<part> on the part', () => {
    render(<Combobox label="Search" options={OPTIONS} classNames={{ label: 'my-label' }} />);
    const label = screen.getByText('Search');
    expect(label.className).toContain('my-label');
    expect(label.className).toContain('fkc-combobox__label');
  });

  it('unstyled removes the base class but keeps the consumer class and data-* attributes', () => {
    render(
      <Combobox
        label="Search"
        options={OPTIONS}
        unstyled
        className="app-combobox"
        data-testid="combobox-root"
      />
    );
    const root = screen.getByTestId('combobox-root') as HTMLElement;
    expect(root.className).toBe('app-combobox');
    expect(root.className).not.toContain('fkc-combobox');
    expect(root.getAttribute('data-fkc-size')).toBe('md');
  });

  it('puts style on the root', () => {
    render(
      <Combobox
        label="Search"
        options={OPTIONS}
        data-testid="combobox-root"
        style={{ marginTop: 4 }}
      />
    );
    const root = screen.getByTestId('combobox-root') as HTMLElement;
    expect(root.style.marginTop).toBe('4px');
  });
});
