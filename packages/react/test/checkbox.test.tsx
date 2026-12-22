/**
 * Spec tests — Checkbox and CheckboxGroup (spec/components/Checkbox.md)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Checkbox, CheckboxGroup, ForgeKCProvider } from '../src';

afterEach(cleanup);

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'checkbox.css'),
  'utf8'
);

describe('Checkbox — DOM props land on the native control', () => {
  it('keeps tabIndex and focus handlers on the input', () => {
    const onFocus = vi.fn();
    render(
      <Checkbox label="Terms" tabIndex={-1} onFocus={onFocus} />
    );
    const input = screen.getByRole('checkbox', { name: 'Terms' }) as HTMLInputElement;
    expect(input.getAttribute('tabindex')).toBe('-1');
    fireEvent.focus(input);
    expect(onFocus).toHaveBeenCalledTimes(1);

    const root = input.closest('.fkc-checkbox') as HTMLElement;
    expect(root.hasAttribute('tabindex')).toBe(false);
  });
});

const rule = (selector: string) => {
  const marker = `\n  ${selector} {`;
  const start = css.indexOf(marker);
  expect(start, `missing ${selector}`).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('\n  }', start));
};

const groupCss = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'checkbox-group.css'),
  'utf8'
);

describe('Checkbox — render and state', () => {
  it('native input inside the label, linked label and part classes', () => {
    render(<Checkbox label="I accept the terms" />);
    const field = screen.getByLabelText('I accept the terms') as HTMLInputElement;
    expect(field.type).toBe('checkbox');
    expect(field.className).toContain('fkc-checkbox__field');
    expect(field.closest('label')!.className).toContain('fkc-checkbox__control');
    expect(document.querySelector('.fkc-checkbox')).toBeTruthy();
    expect(document.querySelector('.fkc-checkbox__indicator')).toBeTruthy();
  });

  it('controlled: onChange receives the boolean (not the event)', () => {
    const onChange = vi.fn();
    render(<Checkbox label="L" checked onChange={onChange} />);
    const field = screen.getByLabelText('L') as HTMLInputElement;
    expect(field.checked).toBe(true);
    fireEvent.click(field);
    expect(onChange).toHaveBeenCalledWith(false);
    expect(onChange.mock.calls[0]![0]).toBe(false); // value, not the event
  });

  it('uncontrolled: defaultChecked starts', () => {
    render(<Checkbox label="U" defaultChecked />);
    expect((screen.getByLabelText('U') as HTMLInputElement).checked).toBe(true);
  });

  it('indeterminate: applies in the DOM and flags data-fkc-state', () => {
    render(<Checkbox label="T" indeterminate checked={false} onChange={() => {}} />);
    const field = screen.getByLabelText('T') as HTMLInputElement;
    expect(field.indeterminate).toBe(true);
    expect(document.querySelector('.fkc-checkbox')!.getAttribute('data-fkc-state')).toBe(
      'indeterminate'
    );
  });

  it('without indeterminate there is no data-fkc-state', () => {
    render(<Checkbox label="S" checked onChange={() => {}} />);
    expect(
      document.querySelector('.fkc-checkbox')!.hasAttribute('data-fkc-state')
    ).toBe(false);
  });

  it('a click clears the mixed state in the DOM and on the root', () => {
    const onChange = vi.fn();
    render(<Checkbox label="I" indeterminate checked={false} onChange={onChange} />);
    const field = screen.getByLabelText('I') as HTMLInputElement;
    expect(field.indeterminate).toBe(true);
    fireEvent.click(field);
    expect(field.indeterminate).toBe(false);
    expect(
      document.querySelector('.fkc-checkbox')!.hasAttribute('data-fkc-state')
    ).toBe(false);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('re-rendering with the prop still mixed restores a cleared DOM state', () => {
    const { rerender } = render(
      <Checkbox label="R" indeterminate checked={false} onChange={() => {}} />
    );
    const field = screen.getByLabelText('R') as HTMLInputElement;
    field.indeterminate = false;
    rerender(<Checkbox label="R" indeterminate checked={false} onChange={() => {}} />);
    expect(field.indeterminate).toBe(true);
  });

  it('merges a caller aria-describedby with the hint id', () => {
    render(<Checkbox label="A" aria-describedby="external-note" hint="Pick one" />);
    const field = screen.getByLabelText('A');
    const ids = field.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain('external-note');
    expect(ids).toContain(screen.getByText('Pick one').id);
  });

  it('keeps a caller aria-describedby when there is no hint or error', () => {
    render(<Checkbox label="A" aria-describedby="external-note" />);
    expect(screen.getByLabelText('A').getAttribute('aria-describedby')).toBe('external-note');
  });

  it('error: aria-invalid, data-fkc-invalid and error part with id', () => {
    render(<Checkbox label="E" error="Required" checked onChange={() => {}} />);
    const field = screen.getByLabelText('E');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-checkbox')!.hasAttribute('data-fkc-invalid')).toBe(true);
    const error = screen.getByText('Required');
    expect(field.getAttribute('aria-describedby')).toBe(error.id);
  });

  it('disabled: attribute + data-fkc-disabled', () => {
    render(<Checkbox label="D" disabled />);
    const field = screen.getByLabelText('D') as HTMLInputElement;
    expect(field.disabled).toBe(true);
    expect(document.querySelector('.fkc-checkbox')!.hasAttribute('data-fkc-disabled')).toBe(true);
  });

  it('error true: invalid without a message element', () => {
    render(<Checkbox label="B" error />);
    const field = screen.getByLabelText('B');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-checkbox')!.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(field.hasAttribute('aria-describedby')).toBe(false);
    expect(document.querySelector('.fkc-checkbox__error')).toBeNull();
  });

  it('errorMessage only: invalid and message linked by aria-describedby', () => {
    render(<Checkbox label="M" error="Must accept" />);
    const field = screen.getByLabelText('M');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-checkbox')!.hasAttribute('data-fkc-invalid')).toBe(true);
    const message = screen.getByText('Must accept');
    expect(field.getAttribute('aria-describedby')).toBe(message.id);
  });

  it('error string only: message shown (backward compatible)', () => {
    render(<Checkbox label="S2" error="Required" />);
    const field = screen.getByLabelText('S2');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    const message = screen.getByText('Required');
    expect(field.getAttribute('aria-describedby')).toBe(message.id);
  });

  it('error true plus errorMessage: the message is shown', () => {
    render(<Checkbox label="W" error="Fill this" />);
    const field = screen.getByLabelText('W');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    const message = screen.getByText('Fill this');
    expect(field.getAttribute('aria-describedby')).toBe(message.id);
  });

  it('error false with no message: not invalid', () => {
    render(<Checkbox label="F" error={false} />);
    const field = screen.getByLabelText('F');
    expect(field.hasAttribute('aria-invalid')).toBe(false);
    expect(document.querySelector('.fkc-checkbox')!.hasAttribute('data-fkc-invalid')).toBe(false);
    expect(field.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('Checkbox — stylesheet', () => {
  it('the label shrinks and wraps a long unbroken token', () => {
    const label = rule('.fkc-checkbox__label');
    expect(label).toContain('min-inline-size: 0');
    expect(label).toContain('overflow-wrap: anywhere');
  });

  it('draws every stroke with the stroke token', () => {
    expect(rule('.fkc-checkbox__indicator')).toContain(
      'border: var(--fkc-stroke-2) solid var(--fkc-checkbox-border-color)'
    );
    expect(rule('.fkc-checkbox__field:checked + .fkc-checkbox__indicator::after')).toContain(
      'border-width: 0 var(--fkc-stroke-2) var(--fkc-stroke-2) 0'
    );
    expect(
      rule('.fkc-checkbox__field:indeterminate + .fkc-checkbox__indicator::after')
    ).toContain('block-size: var(--fkc-stroke-2)');
  });

  it('scales the checkmark with the box size instead of literal lengths', () => {
    const mark = rule('.fkc-checkbox__field:checked + .fkc-checkbox__indicator::after');
    expect(mark).toContain('inline-size: calc(var(--fkc-checkbox-size) * 0.3)');
    expect(mark).toContain('block-size: calc(var(--fkc-checkbox-size) * 0.55)');
    expect(mark).not.toMatch(/\d(rem|px)/);
  });

  it('keeps the checked and mixed marks visible in forced-colors mode', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('.fkc-checkbox__field:checked + .fkc-checkbox__indicator');
    expect(forced).toContain('.fkc-checkbox__field:indeterminate + .fkc-checkbox__indicator');
    expect(forced).toContain('HighlightText');
  });

  it('does not style an error part that FieldMessages never renders', () => {
    expect(css).not.toContain('.fkc-checkbox__error');
  });
});

describe('CheckboxGroup (spec sections 3 and 4)', () => {
  const options = [
    { value: 'a', label: 'Option A' },
    { value: 'b', label: 'Option B' },
    { value: 'c', label: 'Option C', disabled: true }
  ];

  it('fieldset with legend and one option per item', () => {
    render(<CheckboxGroup label="Topics" options={options} value={[]} onChange={() => {}} />);
    expect(screen.getByText('Topics').tagName).toBe('LEGEND');
    expect(screen.getByLabelText('Option A')).toBeTruthy();
    expect(screen.getByLabelText('Option B')).toBeTruthy();
    expect((screen.getByLabelText('Option C') as HTMLInputElement).disabled).toBe(true);
  });

  it('toggling emits the full array (value, not the event)', () => {
    const onChange = vi.fn();
    render(
      <CheckboxGroup label="G" options={options} value={['a']} onChange={onChange} />
    );
    fireEvent.click(screen.getByLabelText('Option B'));
    expect(onChange).toHaveBeenCalledWith(['a', 'b']);
    expect(Array.isArray(onChange.mock.calls[0]![0])).toBe(true);
  });

  it('unchecking emits the array without the value', () => {
    const onChange = vi.fn();
    render(
      <CheckboxGroup label="G" options={options} value={['a', 'b']} onChange={onChange} />
    );
    fireEvent.click(screen.getByLabelText('Option A'));
    expect(onChange).toHaveBeenCalledWith(['b']);
  });

  it('uncontrolled with defaultValue starts with the checked options', () => {
    render(
      <CheckboxGroup label="G" options={options} defaultValue={['b']} onChange={() => {}} />
    );
    expect((screen.getByLabelText('Option B') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Option A') as HTMLInputElement).checked).toBe(false);
  });

  it('aggregated error and disabled: aria + data-fkc-* on the fieldset', () => {
    render(
      <CheckboxGroup label="G" options={options} value={[]} onChange={() => {}} error="Choose one" disabled />
    );
    const group = document.querySelector('.fkc-checkbox-group')!;
    expect(group.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(group.hasAttribute('data-fkc-disabled')).toBe(true);
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect((screen.getByLabelText('Option A') as HTMLInputElement).disabled).toBe(true);
    const error = screen.getByText('Choose one');
    expect(group.getAttribute('aria-describedby')).toBe(error.id);
  });

  it('error true: invalid without a message element', () => {
    render(<CheckboxGroup label="G" options={options} value={[]} onChange={() => {}} error />);
    const group = document.querySelector('.fkc-checkbox-group')!;
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(group.hasAttribute('aria-describedby')).toBe(false);
    expect(document.querySelector('.fkc-checkbox-group__error')).toBeNull();
  });

  it('errorMessage only: invalid and message linked by aria-describedby', () => {
    render(
      <CheckboxGroup
        label="G"
        options={options}
        value={[]}
        onChange={() => {}}
        error="Pick at least one"
      />
    );
    const group = document.querySelector('.fkc-checkbox-group')!;
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.hasAttribute('data-fkc-invalid')).toBe(true);
    const message = screen.getByText('Pick at least one');
    expect(group.getAttribute('aria-describedby')).toBe(message.id);
  });

  it('error string only: message shown (backward compatible)', () => {
    render(
      <CheckboxGroup label="G" options={options} value={[]} onChange={() => {}} error="Required" />
    );
    const group = document.querySelector('.fkc-checkbox-group')!;
    expect(group.getAttribute('aria-invalid')).toBe('true');
    const message = screen.getByText('Required');
    expect(group.getAttribute('aria-describedby')).toBe(message.id);
  });

  it('error true plus errorMessage: the message is shown', () => {
    render(
      <CheckboxGroup
        label="G"
        options={options}
        value={[]}
        onChange={() => {}}
        error="Fill the group"
      />
    );
    const group = document.querySelector('.fkc-checkbox-group')!;
    expect(group.getAttribute('aria-invalid')).toBe('true');
    const message = screen.getByText('Fill the group');
    expect(group.getAttribute('aria-describedby')).toBe(message.id);
    expect(screen.queryByText('true')).toBeNull();
  });

  it('error false with no message: not invalid', () => {
    render(
      <CheckboxGroup label="G" options={options} value={[]} onChange={() => {}} error={false} />
    );
    const group = document.querySelector('.fkc-checkbox-group')!;
    expect(group.hasAttribute('aria-invalid')).toBe(false);
    expect(group.hasAttribute('data-fkc-invalid')).toBe(false);
    expect(group.hasAttribute('aria-describedby')).toBe(false);
    expect(document.querySelector('.fkc-checkbox-group__error')).toBeNull();
  });

  it('horizontal sets data-fkc-orientation="horizontal" on the fieldset', () => {
    render(
      <CheckboxGroup
        label="G"
        options={options}
        value={[]}
        onChange={() => {}}
        orientation="horizontal"
      />
    );
    expect(document.querySelector('.fkc-checkbox-group')!.getAttribute('data-fkc-orientation')).toBe(
      'horizontal'
    );
  });

  it('defaults to vertical', () => {
    render(<CheckboxGroup label="G" options={options} value={[]} onChange={() => {}} />);
    expect(document.querySelector('.fkc-checkbox-group')!.getAttribute('data-fkc-orientation')).toBe(
      'vertical'
    );
  });

  it('required adds the shared marker with its hidden word and no aria-required on the fieldset (not allowed on a group)', () => {
    render(<CheckboxGroup label="G" options={options} value={[]} onChange={() => {}} required />);
    const group = document.querySelector('.fkc-checkbox-group')!;
    expect(group.hasAttribute('aria-required')).toBe(false);
    expect(group.querySelector('.fkc-form-field__required')).toBeTruthy();
  });

  it('merges a caller aria-describedby with the hint id', () => {
    render(
      <CheckboxGroup
        label="G"
        options={options}
        value={[]}
        onChange={() => {}}
        aria-describedby="external-note"
        hint="Pick some"
      />
    );
    const group = document.querySelector('.fkc-checkbox-group')!;
    const ids = group.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain('external-note');
    expect(ids).toContain(screen.getByText('Pick some').id);
  });

  it('keeps a caller aria-invalid when the group is valid', () => {
    render(
      <CheckboxGroup label="G" options={options} value={[]} onChange={() => {}} aria-invalid="true" />
    );
    expect(document.querySelector('.fkc-checkbox-group')!.getAttribute('aria-invalid')).toBe('true');
  });

  it('emits the values in option order, not click order', () => {
    const onChange = vi.fn();
    render(<CheckboxGroup label="G" options={options} defaultValue={[]} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Option B'));
    fireEvent.click(screen.getByLabelText('Option A'));
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
  });

  it('drops values that are no longer in options', () => {
    const onChange = vi.fn();
    render(
      <CheckboxGroup label="G" options={options} defaultValue={['a', 'gone']} onChange={onChange} />
    );
    fireEvent.click(screen.getByLabelText('Option B'));
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
  });

  it('renders one checkbox per unique value', () => {
    render(
      <CheckboxGroup
        label="G"
        options={[
          { value: 'a', label: 'First' },
          { value: 'a', label: 'Second' },
          { value: 'b', label: 'Third' }
        ]}
      />
    );
    expect(screen.queryByLabelText('Second')).toBeNull();
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  });

  it('names the fieldset with a hidden legend when no label is given', () => {
    render(<CheckboxGroup options={options} value={[]} onChange={() => {}} />);
    const group = screen.getByRole('group', { name: 'Options' });
    const legend = group.querySelector('legend')!;
    expect(legend.className).toContain('fkc-visually-hidden');
  });

  it('uses a caller aria-label instead of the hidden legend', () => {
    render(<CheckboxGroup options={options} value={[]} aria-label="Filters" onChange={() => {}} />);
    expect(screen.getByRole('group', { name: 'Filters' })).toBeTruthy();
    expect(document.querySelector('.fkc-checkbox-group legend')).toBeNull();
  });
});

describe('CheckboxGroup — stylesheet', () => {
  it('does not style an error part that FieldMessages never renders', () => {
    expect(css).not.toContain('.fkc-checkbox-group__error');
  });

  it('does not declare an error part without a class', () => {
    const contract = JSON.parse(
      readFileSync(
        path.resolve(process.cwd(), 'src', 'CheckboxGroup', 'component.json'),
        'utf8'
      )
    );
    expect(contract.parts).not.toContain('error');
  });

  it('keeps the error line distinguishable in forced-colors mode', () => {
    expect(groupCss).toContain('@media (forced-colors: active)');
    expect(groupCss).toContain('.fkc-checkbox-group > .fkc-field-error');
  });
});

describe('Checkbox — customization contract', () => {
  it('applies props from components.defaults.Checkbox and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Checkbox: { size: 'lg', label: 'From config' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Checkbox />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-checkbox')!.getAttribute('data-fkc-size')).toBe('lg');
    expect(screen.getByLabelText('From config')).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Checkbox size="sm" label="Mine" />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-checkbox')!.getAttribute('data-fkc-size')).toBe('sm');
    expect(screen.getByLabelText('Mine')).toBeTruthy();
  });

  it('puts classNames.root on the root and classNames.<part> on each part', () => {
    render(
      <Checkbox
        label="A"
        className="root-class"
        classNames={{
          root: 'named-root',
          control: 'control-class',
          field: 'field-class',
          indicator: 'indicator-class',
          label: 'label-class'
        }}
      />
    );
    const root = document.querySelector('.fkc-checkbox') as HTMLElement;
    expect(root.className).toBe('fkc-checkbox named-root root-class');
    expect(root.querySelector('label')!.className).toBe('fkc-checkbox__control control-class');
    expect(screen.getByLabelText('A').className).toBe('fkc-checkbox__field field-class');
    expect(document.querySelector('.fkc-checkbox__indicator')!.className).toBe(
      'fkc-checkbox__indicator indicator-class'
    );
    expect(screen.getByText('A').className).toBe('fkc-checkbox__label label-class');
  });

  it('unstyled removes the fkc-* classes but keeps data-* and consumer classes', () => {
    render(
      <Checkbox label="A" unstyled className="app-checkbox" classNames={{ field: 'app-field' }} />
    );
    const root = document.querySelector('div.app-checkbox') as HTMLElement;
    expect(root.className).toBe('app-checkbox');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    const field = screen.getByLabelText('A') as HTMLInputElement;
    expect(field.className).toBe('app-field');
    expect(field.className).not.toContain('fkc-checkbox');
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Checkbox
        label="A"
        data-testid="checkbox-root"
        style={{ width: '12rem' }}
        styles={{ field: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('checkbox-root') as HTMLElement;
    const field = screen.getByLabelText('A') as HTMLInputElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(field.style.color).toBe('red');
    expect(field.style.width).toBe('');
  });

  it('keeps id, name, autoComplete, inputMode and aria-* on the native input', () => {
    render(
      <Checkbox
        label="A"
        id="agree"
        name="agree"
        autoComplete="off"
        inputMode="none"
        aria-describedby="note"
        data-testid="root"
      />
    );
    const field = screen.getByRole('checkbox') as HTMLInputElement;
    expect(field.id).toBe('agree');
    expect(field.name).toBe('agree');
    expect(field.getAttribute('autocomplete')).toBe('off');
    expect(field.getAttribute('inputmode')).toBe('none');
    expect(field.getAttribute('aria-describedby')).toBe('note');
    const root = screen.getByTestId('root');
    expect(root.tagName).toBe('DIV');
    expect(root.hasAttribute('id')).toBe(false);
    expect(root.hasAttribute('name')).toBe(false);
  });

  it('keeps style and arbitrary DOM props on the root and native control props on the input', () => {
    render(
      <Checkbox
        label="A"
        style={{ width: '10rem' }}
        title="root tip"
        data-testid="root"
        id="agree"
        name="agree"
        value="yes"
        required
        autoFocus
        aria-describedby="note"
      />
    );
    const root = screen.getByTestId('root') as HTMLElement;
    const field = screen.getByRole('checkbox') as HTMLInputElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('10rem');
    expect(root.title).toBe('root tip');
    expect(field.style.width).toBe('');
    expect(field.title).toBe('');
    expect(field.id).toBe('agree');
    expect(field.name).toBe('agree');
    expect(field.value).toBe('yes');
    expect(field.required).toBe(true);
    expect(field.getAttribute('aria-describedby')).toBe('note');
    expect(document.activeElement).toBe(field);
  });

  it('feeds color and background into the component tokens', () => {
    render(<Checkbox label="A" color="#111111" background="--brand-bg" />);
    const root = document.querySelector('.fkc-checkbox') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-checkbox-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-checkbox-bg')).toBe('var(--brand-bg)');
  });
});
