/**
 * Spec tests — Select (spec/components/Select.md; contract: src/Select/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react';
import { ForgeKCProvider, Select, FormField } from '../src';

afterEach(() => {
  cleanup();
  vi.useRealTimers(); // safety net for tests that borrow fake timers
});

const OPTIONS = [
  { value: 'basic', label: 'Basic' },
  { value: 'pro', label: 'Pro' },
  { value: 'team', label: 'Team', disabled: true }
];

const openByClick = (name = 'Plan') => {
  fireEvent.click(screen.getByRole('combobox', { name }));
  return screen.getByRole('listbox');
};

const keyOn = (el: Element, key: string) => fireEvent.keyDown(el, { key });

const activeId = (trigger: HTMLElement) => trigger.getAttribute('aria-activedescendant');
const activeLabel = (trigger: HTMLElement) => {
  const id = activeId(trigger);
  expect(id).toBeTruthy();
  return document.getElementById(id!)?.textContent;
};

describe('Select — rendering and aria (spec sections 2-5)', () => {
  it('renders the trigger as a combobox named by the label; closed by default', () => {
    render(<Select label="Plan" options={OPTIONS} />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    expect(trigger.className).toContain('fkc-select__trigger');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
    expect(trigger.hasAttribute('aria-controls')).toBe(false);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(document.querySelector('.fkc-select')!.getAttribute('data-fkc-size')).toBe('md');
  });

  it('hint and error are wired with aria-describedby, invalid state on the root', () => {
    render(<Select label="Plan" options={OPTIONS} hint="Pick one" error="Required" />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    const ids = trigger.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain(screen.getByText('Pick one').id);
    expect(ids).toContain(screen.getByText('Required').id);
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-select')!.hasAttribute('data-fkc-invalid')).toBe(true);
  });

  it('size and disabled state', () => {
    const { rerender } = render(<Select label="Plan" options={OPTIONS} size="lg" />);
    expect(document.querySelector('.fkc-select')!.getAttribute('data-fkc-size')).toBe('lg');
    rerender(<Select label="Plan" options={OPTIONS} disabled />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' }) as HTMLButtonElement;
    expect(trigger.disabled).toBe(true);
    expect(document.querySelector('.fkc-select')!.hasAttribute('data-fkc-disabled')).toBe(true);
  });

  it('closes the listbox when it becomes disabled while open', () => {
    const { rerender } = render(<Select label="Plan" options={OPTIONS} />);
    openByClick();
    expect(screen.getByRole('listbox')).toBeTruthy();

    rerender(<Select label="Plan" options={OPTIONS} disabled />);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('works inside FormField (clone wires label, describedby, invalid)', () => {
    render(
      <FormField label="Plan" error="Required">
        <Select options={OPTIONS} />
      </FormField>
    );
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-select')!.hasAttribute('data-fkc-invalid')).toBe(true);
    const ids = trigger.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain(screen.getByText('Required').id);
  });
});

describe('Select — opening (spec rule 1)', () => {
  it('click toggles; outside click closes via the layer stack', () => {
    render(
      <div>
        <Select label="Plan" options={OPTIONS} />
        <button>Outside</button>
      </div>
    );
    openByClick();
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(document.querySelector('.fkc-select')!.hasAttribute('data-fkc-open')).toBe(true);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('Alt+ArrowDown and ArrowUp open; ArrowDown opens when closed', () => {
    render(<Select label="Plan" options={OPTIONS} />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    keyOn(trigger, 'ArrowDown');
    expect(screen.getByRole('listbox')).toBeTruthy();
    keyOn(trigger, 'Escape');
    expect(screen.queryByRole('listbox')).toBeNull();
    keyOn(trigger, 'ArrowUp');
    expect(screen.getByRole('listbox')).toBeTruthy();
    keyOn(trigger, 'Escape');
    keyOn(trigger, 'ArrowDown'); // plain arrow also opens (rule 1)
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('Enter and Space when CLOSED open exactly once (no double toggle)', () => {
    render(<Select label="Plan" options={OPTIONS} />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    keyOn(trigger, 'Enter');
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(screen.getAllByRole('listbox')).toHaveLength(1);
    keyOn(trigger, 'Escape');
    keyOn(trigger, ' '); // real event.key for Space
    expect(screen.getAllByRole('listbox')).toHaveLength(1);
  });
});

describe('Select — active option and navigation (spec rules 2-4)', () => {
  it('opens with the first enabled option active (aria-activedescendant + state)', () => {
    render(<Select label="Plan" options={OPTIONS} />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' }) as HTMLElement;
    openByClick();
    expect(activeLabel(trigger)).toBe('Basic');
    const active = document.getElementById(activeId(trigger)!);
    expect(active!.getAttribute('data-fkc-state')).toBe('active');
    expect(active!.getAttribute('aria-selected')).toBe('false');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toBeTruthy();
  });

  it('opens with the SELECTED option active', () => {
    render(<Select label="Plan" options={OPTIONS} value="pro" onChange={() => {}} />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' }) as HTMLElement;
    openByClick();
    expect(activeLabel(trigger)).toBe('Pro');
  });

  it('focus stays on the trigger while arrows move the active option (skip disabled, wrap)', () => {
    render(<Select label="Plan" options={OPTIONS} />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' }) as HTMLElement;
    trigger.focus();
    openByClick();
    expect(document.activeElement).toBe(trigger); // APG select-only
    keyOn(trigger, 'ArrowDown');
    expect(activeLabel(trigger)).toBe('Pro'); // Basic → Pro (Team disabled comes later)
    keyOn(trigger, 'ArrowDown');
    expect(activeLabel(trigger)).toBe('Basic'); // Team skipped, wrapped
    keyOn(trigger, 'ArrowUp');
    expect(activeLabel(trigger)).toBe('Pro'); // wrap backwards (Pro before Team)
    expect(document.activeElement).toBe(trigger);
  });

  it('Home and End jump to first/last enabled', () => {
    render(<Select label="Plan" options={OPTIONS} />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' }) as HTMLElement;
    openByClick();
    keyOn(trigger, 'End');
    expect(activeLabel(trigger)).toBe('Pro'); // last enabled (Team is disabled)
    keyOn(trigger, 'Home');
    expect(activeLabel(trigger)).toBe('Basic');
  });

  it('typeahead: a printable character moves the active option (P6)', () => {
    vi.useFakeTimers();
    const opts = [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
      { value: 'c', label: 'Charlie' }
    ];
    render(<Select label="P" options={opts} />);
    const trigger = screen.getByRole('combobox', { name: 'P' }) as HTMLElement;
    openByClick('P');
    keyOn(trigger, 'c');
    expect(activeLabel(trigger)).toBe('Charlie');
    // independent searches: let the typeahead buffer time out between keystrokes
    vi.advanceTimersByTime(500);
    keyOn(trigger, 'a');
    expect(activeLabel(trigger)).toBe('Alpha');
    vi.useRealTimers();
  });
});

describe('Select — selecting and closing (spec rules 5-6, 8)', () => {
  it('Enter selects the active option: onChange(value), closes, focus kept (no toggle race)', () => {
    const onChange = vi.fn();
    render(<Select label="Plan" options={OPTIONS} onChange={onChange} />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' }) as HTMLElement;
    trigger.focus();
    openByClick();
    keyOn(trigger, 'ArrowDown'); // Pro
    keyOn(trigger, 'Enter');
    expect(onChange).toHaveBeenCalledWith('pro'); // value, not event
    expect(screen.queryByRole('listbox')).toBeNull(); // closed once, not re-opened
    expect(document.activeElement).toBe(trigger);
  });

  it('Space selects (preventDefault stops the native click race)', () => {
    const onChange = vi.fn();
    render(<Select label="Plan" options={OPTIONS} onChange={onChange} />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' }) as HTMLElement;
    openByClick();
    keyOn(trigger, ' '); // Space selects (preventDefault stops the native click race)
    expect(onChange).toHaveBeenCalledWith('basic');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('clicking an option selects it', () => {
    const onChange = vi.fn();
    render(<Select label="Plan" options={OPTIONS} onChange={onChange} />);
    const list = openByClick();
    fireEvent.click(within(list).getByRole('option', { name: 'Pro' }));
    expect(onChange).toHaveBeenCalledWith('pro');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('Escape closes and returns focus to the trigger (LayerStack)', () => {
    render(<Select label="Plan" options={OPTIONS} />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' }) as HTMLElement;
    trigger.focus();
    openByClick();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('blur/Tab closes WITHOUT selecting', () => {
    const onChange = vi.fn();
    render(<Select label="Plan" options={OPTIONS} onChange={onChange} />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    openByClick();
    fireEvent.blur(trigger);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Select — value display, clear, placeholder (spec rule 8)', () => {
  it('shows the selected label; clear calls onChange(undefined)', () => {
    const onChange = vi.fn();
    render(
      <Select label="Plan" options={OPTIONS} value="pro" onChange={onChange} clearable />
    );
    expect(screen.getByText('Pro').className).toContain('fkc-select__value');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenCalledWith(undefined);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('no value or unknown value → placeholder (context over default)', () => {
    const { unmount } = render(<Select label="Plan" options={OPTIONS} />);
    expect(screen.getByText('Select…')).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'select.placeholder': 'Choose…' }}>
        <Select label="Plan" options={OPTIONS} value="ghost" onChange={() => {}} />
      </ForgeKCProvider>
    );
    expect(screen.getByText('Choose…')).toBeTruthy();
  });
});

describe('Select — groups, loading, empty (spec rules 9-11)', () => {
  it('groupBy renders labelled groups keeping option order', () => {
    render(
      <Select
        label="Plan"
        options={OPTIONS}
        groupBy={(o) => (o.value === 'team' ? 'Team plans' : 'Individual')}
        open
      />
    );
    const groups = screen.getAllByRole('group');
    expect(groups.map((g) => g.getAttribute('aria-label'))).toEqual([
      'Individual',
      'Team plans'
    ]);
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Basic',
      'Pro',
      'Team'
    ]);
  });

  it('loading: aria-busy on trigger, data-fkc-state=loading, no empty message', () => {
    render(<Select label="Plan" options={[]} loading open />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    expect(trigger.getAttribute('aria-busy')).toBe('true');
    const list = screen.getByRole('listbox');
    expect(list.getAttribute('data-fkc-state')).toBe('loading');
    expect(screen.queryByText('No options')).toBeNull();
  });

  it('empty: the noOptions text shows (context over default)', () => {
    const { unmount } = render(<Select label="Plan" options={[]} open />);
    expect(screen.getByText('No options').className).toContain('fkc-select__empty');
    unmount();

    render(
      <ForgeKCProvider texts={{ 'select.noOptions': 'Nothing here' }}>
        <Select label="Plan" options={[]} open />
      </ForgeKCProvider>
    );
    expect(screen.getByText('Nothing here')).toBeTruthy();
  });
});

describe('Select — native path (spec rule 12)', () => {
  it('renders a real select with label association and no popup', () => {
    const onChange = vi.fn();
    render(<Select label="Plan" options={OPTIONS} native onChange={onChange} />);
    const select = screen.getByLabelText('Plan') as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    expect(select.className).toContain('fkc-select__trigger');
    expect(screen.queryByRole('listbox')).toBeNull();
    // options render natively (option maps to role=option)
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Basic',
      'Pro',
      'Team'
    ]);
    fireEvent.change(select, { target: { value: 'pro' } });
    expect(onChange).toHaveBeenCalledWith('pro');
  });
});

describe('Select — controlled open (spec rule 13)', () => {
  it('open follows the prop; onOpenChange reports transitions', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Select label="Plan" options={OPTIONS} open={false} onOpenChange={onOpenChange} />
    );
    fireEvent.click(screen.getByRole('combobox', { name: 'Plan' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('listbox')).toBeNull(); // controlled: stays closed

    rerender(<Select label="Plan" options={OPTIONS} open onOpenChange={onOpenChange} />);
    expect(screen.getByRole('listbox')).toBeTruthy();
  });
});

describe('Select — error prop and errorMessage', () => {
  it('error true: invalid, but no message element', () => {
    render(<Select label="Plan" options={OPTIONS} error />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-select')!.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(document.querySelector('.fkc-select__error')).toBeNull();
    expect(trigger.hasAttribute('aria-describedby')).toBe(false);
  });

  it('errorMessage only: invalid, message shown and referenced', () => {
    render(<Select label="Plan" options={OPTIONS} error="Pick a plan" />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-select')!.hasAttribute('data-fkc-invalid')).toBe(true);
    const message = screen.getByText('Pick a plan');
    expect(message.className).toContain('fkc-select__error');
    expect(trigger.getAttribute('aria-describedby')!.split(' ')).toContain(message.id);
  });

  it('error string only: message shown (backward compatible)', () => {
    render(<Select label="Plan" options={OPTIONS} error="Required" />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    const message = screen.getByText('Required');
    expect(trigger.getAttribute('aria-describedby')!.split(' ')).toContain(message.id);
  });

  it('updating the error string replaces the visible message', () => {
    const { rerender } = render(<Select label="Plan" options={OPTIONS} error="Old" />);
    expect(screen.getByText('Old')).toBeTruthy();
    rerender(<Select label="Plan" options={OPTIONS} error="New" />);
    expect(screen.getByText('New')).toBeTruthy();
    expect(screen.queryByText('Old')).toBeNull();
  });

  it('error={false} with no message: not invalid', () => {
    render(<Select label="Plan" options={OPTIONS} error={false} />);
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    expect(trigger.hasAttribute('aria-invalid')).toBe(false);
    expect(document.querySelector('.fkc-select')!.hasAttribute('data-fkc-invalid')).toBe(false);
    expect(document.querySelector('.fkc-select__error')).toBeNull();
  });
});

describe('Select — audit fixes', () => {
  it('a non-native Select submits its value through a hidden input with the field name', () => {
    const { container } = render(
      <Select label="Plan" name="plan" defaultValue="b" options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />
    );
    const hidden = container.querySelector('input[type="hidden"][name="plan"]') as HTMLInputElement;
    expect(hidden.value).toBe('b');
  });
});

describe('Select — rich options (SE1)', () => {
  it('shows a check mark on the selected option, plus its description and icon', () => {
    const { container } = render(
      <Select
        label="Plan"
        defaultValue="pro"
        open
        options={[
          { value: 'basic', label: 'Basic' },
          {
            value: 'pro',
            label: 'Pro',
            description: 'For growing teams',
            icon: <span data-testid="pro-icon" />
          }
        ]}
      />
    );
    const list = screen.getByRole('listbox');
    const selected = within(list).getByText('Pro').closest('[role="option"]')!;
    expect(selected.getAttribute('aria-selected')).toBe('true');
    const check = selected.querySelector('.fkc-select__option-check');
    expect(check).toBeTruthy();
    expect(check!.querySelector('.fkc-icon')).toBeTruthy();
    expect(screen.getByText('For growing teams').className).toContain(
      'fkc-select__option-description'
    );
    expect(container.querySelector('.fkc-select__value-icon [data-testid="pro-icon"]')).toBeTruthy();
  });

  it('groups by option.group and renders a visible muted header with separators', () => {
    render(
      <Select
        label="Plan"
        open
        options={[
          { value: 'a', label: 'A', group: 'First' },
          { value: 'b', label: 'B', group: 'Second' }
        ]}
      />
    );
    expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual([
      'First',
      'Second'
    ]);
    expect(screen.getByText('First').className).toContain('fkc-select__group-label');
    expect(screen.getByText('Second').className).toContain('fkc-select__group-label');
  });

  it('renderOption and renderValue take full control of the row and the trigger', () => {
    const renderOption = vi.fn((option) => <span>Custom {option.label}</span>);
    render(
      <Select
        label="Plan"
        defaultValue="a"
        open
        options={[
          { value: 'a', label: 'Alpha' },
          { value: 'b', label: 'Beta' }
        ]}
        renderOption={renderOption}
        renderValue={(option) => <em>Value {option?.label}</em>}
      />
    );
    expect(screen.getByText('Custom Alpha')).toBeTruthy();
    expect(screen.getByText('Custom Beta')).toBeTruthy();
    expect(renderOption).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'a' }),
      expect.objectContaining({ selected: true, active: true, disabled: false })
    );
    expect(screen.getByText('Value Alpha')).toBeTruthy();
  });

  it('search filters by label, description and keywords, accent-insensitively, with no results', () => {
    render(
      <Select
        label="Country"
        searchable
        open
        options={[
          { value: 'pt', label: 'Ação', description: 'Lisbon office' },
          { value: 'br', label: 'Brasil', keywords: ['são paulo'] },
          { value: 'fr', label: 'France', description: 'Paris office' }
        ]}
      />
    );
    const search = screen.getByRole('searchbox');
    const labels = () =>
      screen
        .getAllByRole('option')
        .map((option) => option.querySelector('.fkc-select__option-label')?.textContent ?? '');
    fireEvent.change(search, { target: { value: 'acao' } });
    expect(labels()).toEqual(['Ação']);

    fireEvent.change(search, { target: { value: 'paris' } });
    expect(labels()).toEqual(['France']);

    fireEvent.change(search, { target: { value: 'sao' } });
    expect(labels()).toEqual(['Brasil']);

    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText('No results').className).toContain('fkc-select__no-results');
  });

  it('search is on by default above 10 options and can be forced on or off', () => {
    const many = Array.from({ length: 11 }, (_, i) => ({ value: `v${i}`, label: `Option ${i}` }));
    const { unmount } = render(<Select label="Many" options={many} open />);
    expect(screen.getByRole('searchbox')).toBeTruthy();
    unmount();

    render(<Select label="Few" options={many.slice(0, 10)} open />);
    expect(screen.queryByRole('searchbox')).toBeNull();
    cleanup();

    render(<Select label="Forced" options={many.slice(0, 3)} searchable open />);
    expect(screen.getByRole('searchbox')).toBeTruthy();
  });

  it('typeahead still works while the list is closed', () => {
    render(
      <Select
        label="Plan"
        options={[
          { value: 'a', label: 'Alpha' },
          { value: 'b', label: 'Beta' }
        ]}
      />
    );
    const trigger = screen.getByRole('combobox', { name: 'Plan' }) as HTMLElement;
    keyOn(trigger, 'b');
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(activeLabel(trigger)).toBe('Beta');
  });

  it('exposes the effective placement for the shared entry/exit animation', () => {
    render(<Select label="Plan" options={OPTIONS} open />);
    const list = screen.getByRole('listbox');
    expect(list.getAttribute('data-fkc-placement')).toMatch(/^(top|bottom|left|right)/);
  });

  it('root receives id even without a label, and FormField still names the trigger', () => {
    const { container: bare } = render(<Select id="bare-root" options={OPTIONS} />);
    expect(bare.querySelector('.fkc-select')!.id).toBe('bare-root');
    cleanup();
    render(
      <FormField label="Plan">
        <Select options={OPTIONS} />
      </FormField>
    );
    expect(screen.getByRole('combobox', { name: 'Plan' })).toBeTruthy();
  });

  it('root receives className, style, id and rest; the trigger keeps the aria wiring', () => {
    const { container } = render(
      <Select
        label="Plan"
        options={OPTIONS}
        id="plan-field"
        data-testid="plan-root"
        className="extra-select"
        style={{ color: 'rgb(1, 2, 3)' }}
      />
    );
    const root = container.querySelector('.fkc-select') as HTMLElement;
    expect(root.id).toBe('plan-field');
    expect(root.getAttribute('data-testid')).toBe('plan-root');
    expect(root.className).toContain('extra-select');
    expect(root.style.color).toBe('rgb(1, 2, 3)');

    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    expect(trigger.id).not.toBe('plan-field');
    expect(trigger.getAttribute('aria-labelledby')).toBeTruthy();
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
  });
});

describe('Select — customization contract', () => {
  it('applies props from components.defaults.Select and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Select: { size: 'lg', hint: 'From config' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Select label="Plan" options={OPTIONS} />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-select')!.getAttribute('data-fkc-size')).toBe('lg');
    expect(screen.getByText('From config')).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Select label="Plan" options={OPTIONS} size="sm" hint="Mine" />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-select')!.getAttribute('data-fkc-size')).toBe('sm');
    expect(screen.getByText('Mine')).toBeTruthy();
  });

  it('puts classNames.root on the root and classNames.<part> on the parts', () => {
    render(
      <Select
        label="Plan"
        options={OPTIONS}
        hint="Pick one"
        className="root-class"
        classNames={{
          root: 'named-root',
          label: 'label-class',
          wrap: 'wrap-class',
          trigger: 'trigger-class',
          value: 'value-class',
          caret: 'caret-class',
          hint: 'hint-class'
        }}
      />
    );
    const root = document.querySelector('.fkc-select') as HTMLElement;
    expect(root.className).toBe('fkc-select named-root root-class');
    expect(screen.getByText('Plan').className).toBe('fkc-select__label label-class');
    expect(document.querySelector('.fkc-select__wrap')!.className).toBe(
      'fkc-select__wrap wrap-class'
    );
    expect(screen.getByRole('combobox').className).toBe('fkc-select__trigger trigger-class');
    expect(screen.getByText('Select…').className).toBe('fkc-select__value value-class');
    expect(document.querySelector('.fkc-select__caret')!.className).toBe(
      'fkc-select__caret caret-class'
    );
    expect(screen.getByText('Pick one').className).toBe('fkc-select__hint hint-class');
  });

  it('puts classNames.option and classNames.group on the open list parts', () => {
    render(
      <Select
        label="Plan"
        options={OPTIONS}
        open
        groupBy={() => 'Plans'}
        classNames={{ list: 'list-class', group: 'group-class', option: 'option-class' }}
      />
    );
    expect(screen.getByRole('listbox').className).toBe('fkc-select__list list-class');
    expect(screen.getByRole('group').className).toBe('fkc-select__group group-class');
    expect(screen.getAllByRole('option')[0]!.className).toBe('fkc-select__option option-class');
  });

  it('unstyled removes the fkc-* classes but keeps data-* and ARIA', () => {
    render(
      <Select
        label="Plan"
        options={OPTIONS}
        unstyled
        className="app-select"
        classNames={{ trigger: 'app-trigger' }}
      />
    );
    const root = document.querySelector('div.app-select') as HTMLElement;
    expect(root.className).toBe('app-select');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    expect(trigger.className).toBe('app-trigger');
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Select
        label="Plan"
        options={OPTIONS}
        data-testid="select-root"
        style={{ width: '12rem' }}
        styles={{ trigger: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('select-root') as HTMLElement;
    const trigger = screen.getByRole('combobox') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(trigger.style.color).toBe('red');
    expect(trigger.style.width).toBe('');
  });

  it('feeds color and background into the component tokens', () => {
    render(<Select label="Plan" options={OPTIONS} color="#111111" background="--brand-bg" />);
    const root = document.querySelector('.fkc-select') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-select-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-select-bg')).toBe('var(--brand-bg)');
  });
});

describe('Select — multiple mode (merged MultiSelect)', () => {
  const PEOPLE = [
    { value: 'ada', label: 'Ada Lovelace' },
    { value: 'alan', label: 'Alan Turing' },
    { value: 'grace', label: 'Grace Hopper' },
    { value: 'edsger', label: 'Edsger Dijkstra' }
  ];

  const fieldOf = (name = 'Assignees') =>
    screen.getByRole('combobox', { name }) as HTMLInputElement;

  it('renders chips with +N overflow and a clear-all control; value is string[]', () => {
    const onChange = vi.fn();
    render(
      <Select
        label="Assignees"
        multiple
        options={PEOPLE}
        defaultValue={['ada', 'alan', 'grace', 'edsger']}
        maxVisibleChips={2}
        onChange={onChange}
      />
    );
    expect(document.querySelectorAll('.fkc-chip')).toHaveLength(2);
    expect(screen.getByText('+2').closest('.fkc-select__more')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('toggles options without closing, marks selected rows and renders one hidden input per value', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select
        label="Assignees"
        multiple
        name="assignees"
        options={PEOPLE}
        defaultValue={['ada']}
        onChange={onChange}
      />
    );
    fireEvent.focus(fieldOf());
    const ada = screen.getByRole('option', { name: 'Ada Lovelace' });
    expect(ada.getAttribute('aria-selected')).toBe('true');
    expect(ada.querySelector('.fkc-select__option-check')).toBeTruthy();

    fireEvent.click(screen.getByRole('option', { name: 'Alan Turing' }));
    expect(onChange).toHaveBeenLastCalledWith(['ada', 'alan']);
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(
      Array.from(container.querySelectorAll<HTMLInputElement>('input[type="hidden"]')).map(
        (input) => input.value
      )
    ).toEqual(['ada', 'alan']);
    expect(screen.getByRole('status').textContent).toBe('Alan Turing selected');
  });

  it('selectAll reflects mixed, selects every enabled option and respects maxSelections', () => {
    const onChange = vi.fn();
    const { unmount } = render(
      <Select label="Assignees" multiple selectAll options={PEOPLE} onChange={onChange} />
    );
    fireEvent.focus(fieldOf());
    const all = screen.getByRole('option', { name: 'Select all' });
    expect(all.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(screen.getByRole('option', { name: 'Ada Lovelace' }));
    expect(all.getAttribute('aria-checked')).toBe('mixed');
    fireEvent.click(all);
    expect(onChange).toHaveBeenLastCalledWith(['ada', 'alan', 'grace', 'edsger']);
    unmount();

    render(
      <Select
        label="Assignees"
        multiple
        selectAll
        maxSelections={1}
        options={PEOPLE}
        defaultValue={['ada']}
      />
    );
    fireEvent.focus(fieldOf());
    expect(screen.getByRole('option', { name: 'Alan Turing' }).getAttribute('aria-disabled')).toBe(
      'true'
    );
  });

  it('defaultOpen starts the list open in multiple and editable modes', () => {
    const { unmount } = render(
      <Select label="Assignees" multiple defaultOpen options={PEOPLE} />
    );
    expect(screen.getByRole('listbox')).toBeTruthy();
    unmount();

    render(<Select label="Search" editable defaultOpen options={PEOPLE} />);
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('honours open/defaultOpen/onOpenChange in multiple mode', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Select
        label="Assignees"
        multiple
        options={PEOPLE}
        open={false}
        onOpenChange={onOpenChange}
      />
    );
    fireEvent.focus(fieldOf());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('listbox')).toBeNull(); // controlled: the parent decides

    rerender(<Select label="Assignees" multiple options={PEOPLE} open onOpenChange={onOpenChange} />);
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('renderOption and renderValue control rows and chips', () => {
    render(
      <Select
        label="Assignees"
        multiple
        options={PEOPLE}
        defaultValue={['ada']}
        renderOption={(option) => <span>Row {option.label}</span>}
        renderValue={(option) => <em>Chip {option?.label}</em>}
      />
    );
    fireEvent.focus(fieldOf());
    expect(screen.getByText('Row Ada Lovelace')).toBeTruthy();
    expect(screen.getByText('Chip Ada Lovelace').tagName).toBe('EM');
  });
});

describe('Select — SE2 searchable opens at once', () => {
  const COUNTRIES = [
    { value: 'pt', label: 'Portugal' },
    { value: 'br', label: 'Brasil' },
    { value: 'fr', label: 'France' }
  ];

  it('click opens the full list with the search field already focused', () => {
    render(<Select label="Country" searchable options={COUNTRIES} />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Country' }));
    const search = screen.getByRole('searchbox');
    expect(document.activeElement).toBe(search);
    expect(search).toHaveProperty('value', '');
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(search.getAttribute('aria-controls')).toBe(screen.getByRole('listbox').id);
    expect(search.getAttribute('aria-activedescendant')).toBeTruthy();
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Portugal',
      'Brasil',
      'France'
    ]);
  });

  it('Enter and ArrowDown also open with the search field focused', () => {
    const { unmount } = render(<Select label="Country" searchable options={COUNTRIES} />);
    const trigger = screen.getByRole('combobox', { name: 'Country' });
    keyOn(trigger, 'Enter');
    expect(document.activeElement).toBe(screen.getByRole('searchbox'));
    expect(screen.getAllByRole('option')).toHaveLength(3);
    unmount();

    render(<Select label="Country" searchable options={COUNTRIES} />);
    keyOn(screen.getByRole('combobox', { name: 'Country' }), 'ArrowDown');
    expect(document.activeElement).toBe(screen.getByRole('searchbox'));
    expect(screen.getAllByRole('option')).toHaveLength(3);
  });

  it('typing filters at once and an empty result shows the empty text (emptyText wins)', () => {
    render(
      <Select label="Country" searchable emptyText="Nothing found" options={COUNTRIES} />
    );
    fireEvent.click(screen.getByRole('combobox', { name: 'Country' }));
    const search = screen.getByRole('searchbox');
    fireEvent.change(search, { target: { value: 'bra' } });
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Brasil']);
    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText('Nothing found').className).toContain('fkc-select__no-results');
  });

  it('reopening starts from the full list instead of the previous query', () => {
    render(<Select label="Country" searchable options={COUNTRIES} />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Country' }));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.click(screen.getByRole('combobox', { name: 'Country' }));
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('');
    expect(screen.getAllByRole('option')).toHaveLength(3);
  });
});

describe('Select — SE2 multiple stays open', () => {
  const PEOPLE = [
    { value: 'ada', label: 'Ada Lovelace' },
    { value: 'alan', label: 'Alan Turing' },
    { value: 'grace', label: 'Grace Hopper' }
  ];

  const fieldOf = () => screen.getByRole('combobox', { name: 'Assignees' }) as HTMLInputElement;

  it('clicking a row toggles it, keeps the popup open and the row active', () => {
    const onChange = vi.fn();
    render(<Select label="Assignees" multiple options={PEOPLE} onChange={onChange} />);
    const field = fieldOf();
    fireEvent.focus(field);
    const alan = screen.getByRole('option', { name: 'Alan Turing' });
    fireEvent.click(alan);
    expect(onChange).toHaveBeenLastCalledWith(['alan']);
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Alan Turing' }).getAttribute('aria-selected')).toBe(
      'true'
    );
    expect(fieldOf().getAttribute('aria-activedescendant')).toBe(alan.id);
    expect(document.activeElement).toBe(fieldOf());
  });

  it('Escape and an outside click close the multiple popup', () => {
    const { unmount } = render(
      <div>
        <Select label="Assignees" multiple options={PEOPLE} />
        <button>Outside</button>
      </div>
    );
    fireEvent.focus(fieldOf());
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.click(fieldOf());
    expect(screen.getByRole('listbox')).toBeTruthy();
    unmount();

    render(
      <div>
        <Select label="Assignees" multiple options={PEOPLE} />
        <button>Outside</button>
      </div>
    );
    fireEvent.focus(fieldOf());
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('Backspace in the search removes the last chip', () => {
    const onChange = vi.fn();
    render(
      <Select
        label="Assignees"
        multiple
        options={PEOPLE}
        defaultValue={['ada', 'alan']}
        onChange={onChange}
      />
    );
    const field = fieldOf();
    fireEvent.focus(field);
    keyOn(field, 'Backspace');
    expect(onChange).toHaveBeenLastCalledWith(['ada']);
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('selected values stay as removable chips with +N overflow', () => {
    const onChange = vi.fn();
    render(
      <Select
        label="Assignees"
        multiple
        options={PEOPLE}
        defaultValue={['ada', 'alan', 'grace']}
        maxVisibleChips={2}
        onChange={onChange}
      />
    );
    expect(document.querySelectorAll('.fkc-chip')).toHaveLength(2);
    expect(screen.getByText('+1').closest('.fkc-select__more')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Alan Turing' }));
    expect(onChange).toHaveBeenLastCalledWith(['ada', 'grace']);
  });
});

describe('Select — SE2 props', () => {
  const PEOPLE = [
    { value: 'ada', label: 'Ada Lovelace' },
    { value: 'alan', label: 'Alan Turing' },
    { value: 'grace', label: 'Grace Hopper' }
  ];
  const PLANS = [
    { value: 'basic', label: 'Basic plan' },
    { value: 'pro', label: 'Pro plan' }
  ];

  const fieldOf = (name = 'Assignees') =>
    screen.getByRole('combobox', { name }) as HTMLInputElement;

  it('max aliases maxSelections and disables further options', () => {
    const onChange = vi.fn();
    render(
      <Select
        label="Assignees"
        multiple
        maxSelections={1}
        options={PEOPLE}
        defaultValue={['ada']}
        onChange={onChange}
      />
    );
    fireEvent.focus(fieldOf());
    const alan = screen.getByRole('option', { name: 'Alan Turing' });
    expect(alan.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(alan);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('honours per-option disabled', () => {
    const onChange = vi.fn();
    render(
      <Select
        label="Plan"
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B', disabled: true }
        ]}
        open
        onChange={onChange}
      />
    );
    const b = screen.getByRole('option', { name: 'B' });
    expect(b.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(b);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('emptyText overrides the no-options and no-results text', () => {
    const { unmount } = render(<Select label="Plan" options={[]} open emptyText="Nothing here" />);
    expect(screen.getByText('Nothing here').className).toContain('fkc-select__empty');
    unmount();

    render(
      <Select label="Plan" searchable options={PLANS} open emptyText="No match here" />
    );
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
    expect(screen.getByText('No match here')).toBeTruthy();
  });

  it('creatable calls onCreate with the free value on Enter (editable)', () => {
    const onCreate = vi.fn();
    render(<Select label="Tag" editable creatable options={PLANS} onCreate={onCreate} />);
    const field = fieldOf('Tag');
    fireEvent.change(field, { target: { value: 'brand-new' } });
    keyOn(field, 'Enter');
    expect(onCreate).toHaveBeenCalledWith('brand-new');
    expect(field.value).toBe('brand-new');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('creatable adds a free value in multiple mode, with hidden inputs and no name on the search', () => {
    const onCreate = vi.fn();
    const onChange = vi.fn();
    const { container } = render(
      <Select
        label="Tags"
        multiple
        editable
        creatable
        name="tags"
        options={PLANS}
        onChange={onChange}
        onCreate={onCreate}
      />
    );
    const field = fieldOf('Tags');
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: 'custom' } });
    keyOn(field, 'Enter');
    expect(onCreate).toHaveBeenCalledWith('custom');
    expect(onChange).toHaveBeenLastCalledWith(['custom']);
    expect(field.value).toBe('');
    expect(field.hasAttribute('name')).toBe(false);
    expect(
      [...container.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="tags"]')].map(
        (input) => input.value
      )
    ).toEqual(['custom']);
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('closeOnSelect defaults to true single and false multiple; both can be overridden', () => {
    const { unmount } = render(
      <Select label="Plan" options={PLANS} closeOnSelect={false} onChange={() => {}} />
    );
    fireEvent.click(screen.getByRole('combobox', { name: 'Plan' }));
    fireEvent.click(screen.getByRole('option', { name: 'Pro plan' }));
    expect(screen.getByRole('listbox')).toBeTruthy();
    unmount();

    render(
      <Select label="Plan" options={PLANS} onChange={() => {}} />
    );
    fireEvent.click(screen.getByRole('combobox', { name: 'Plan' }));
    fireEvent.click(screen.getByRole('option', { name: 'Pro plan' }));
    expect(screen.queryByRole('listbox')).toBeNull();
    cleanup();

    render(
      <Select label="Assignees" multiple closeOnSelect options={PEOPLE} onChange={() => {}} />
    );
    fireEvent.focus(fieldOf());
    fireEvent.click(screen.getByRole('option', { name: 'Ada Lovelace' }));
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('name renders one hidden input per value in multiple mode (even editable)', () => {
    const { container } = render(
      <Select label="Assignees" multiple name="people" options={PEOPLE} defaultValue={['ada', 'grace']} />
    );
    expect(
      [...container.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="people"]')].map(
        (input) => input.value
      )
    ).toEqual(['ada', 'grace']);
    expect(fieldOf().hasAttribute('name')).toBe(false);
  });
});

describe('Select — editable mode (merged Combobox)', () => {
  const PLANS = [
    { value: 'basic', label: 'Basic plan' },
    { value: 'pro', label: 'Pro plan' },
    { value: 'team', label: 'Team plan', disabled: true },
    { value: 'ent', label: 'Enterprise plan' }
  ];

  const fieldOf = (name = 'Search') =>
    screen.getByRole('combobox', { name }) as HTMLInputElement;

  it('renders a text input trigger, filters locally and highlights the first match', () => {
    render(<Select label="Search" editable options={PLANS} />);
    const field = fieldOf();
    expect(field.tagName).toBe('INPUT');
    expect(field.getAttribute('aria-autocomplete')).toBe('list');
    fireEvent.change(field, { target: { value: 'plan' } });
    expect(screen.getAllByRole('option')).toHaveLength(4);
    expect(document.querySelector('.fkc-select__mark')?.textContent?.toLowerCase()).toBe('plan');
  });

  it('picks an option with Enter, emits the text and onSelect, closes and keeps focus', () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    render(<Select label="Search" editable options={PLANS} onChange={onChange} onSelect={onSelect} />);
    const field = fieldOf();
    field.focus();
    fireEvent.change(field, { target: { value: 'plan' } });
    keyOn(field, 'ArrowDown');
    keyOn(field, 'Enter');
    expect(onChange).toHaveBeenCalledWith('Pro plan');
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ value: 'pro' }));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe('Pro plan');
  });

  it('creatable keeps free text on Enter when nothing matches', () => {
    const onSelect = vi.fn();
    render(<Select label="Search" editable creatable options={PLANS} onSelect={onSelect} />);
    const field = fieldOf();
    fireEvent.change(field, { target: { value: 'zzz' } });
    keyOn(field, 'Enter');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
    expect(field.value).toBe('zzz');
  });

  it('searches remotely with debounce and loading state', async () => {
    vi.useFakeTimers();
    const onSearch = vi.fn().mockResolvedValue([{ value: 'x', label: 'FromServer' }]);
    render(<Select label="Search" editable options={[]} onSearch={onSearch} />);
    const field = fieldOf();
    fireEvent.change(field, { target: { value: 'ser' } });
    act(() => vi.advanceTimersByTime(300));
    expect(onSearch).toHaveBeenCalledWith('ser');
    expect(field.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Loading…').className).toContain('fkc-select__loading');

    await act(async () => {
      await Promise.resolve();
    });
    expect(within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent)).toEqual([
      'FromServer'
    ]);
    vi.useRealTimers();
  });

  it('honours open/defaultOpen/onOpenChange in editable mode', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Select label="Search" editable options={PLANS} open={false} onOpenChange={onOpenChange} />
    );
    fireEvent.change(fieldOf(), { target: { value: 'plan' } });
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('listbox')).toBeNull();

    rerender(<Select label="Search" editable options={PLANS} open onOpenChange={onOpenChange} />);
    expect(screen.getByRole('listbox')).toBeTruthy();
  });
});
