/**
 * Spec tests — RadioGroup (spec/components/RadioGroup.md)
 * Group keyboard handling: native to the browser (spec section 4) — E2E covers arrows/RTL.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRef } from 'react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, RadioGroup } from '../src';

afterEach(cleanup);

const options = [
  { value: 'basic', label: 'Basic' },
  { value: 'pro', label: 'Pro' },
  { value: 'team', label: 'Team', disabled: true }
];

describe('RadioGroup — customization contract', () => {
  const defaults = {
    components: { defaults: { RadioGroup: { size: 'lg', orientation: 'horizontal' } } }
  };

  it('fills undefined props from components.defaults.RadioGroup; props win', () => {
    const { container } = render(
      <ForgeKCProvider config={defaults}>
        <RadioGroup label="P" options={options} />
      </ForgeKCProvider>
    );
    let group = container.querySelector('fieldset')!;
    expect(group.getAttribute('data-fkc-size')).toBe('lg');
    expect(group.getAttribute('data-fkc-orientation')).toBe('horizontal');

    render(
      <ForgeKCProvider config={defaults}>
        <RadioGroup label="P" options={options} size="sm" />
      </ForgeKCProvider>
    );
    group = document.querySelectorAll('fieldset')[1]!;
    expect(group.getAttribute('data-fkc-size')).toBe('sm');
    expect(group.getAttribute('data-fkc-orientation')).toBe('horizontal');
  });

  it('puts classNames and styles on their part, not on the root', () => {
    const { container } = render(
      <RadioGroup
        label="P"
        options={options}
        classNames={{ legend: 'legend-class', mark: 'mark-class' }}
        styles={{ mark: { opacity: 0.5 } }}
      />
    );
    const group = container.querySelector('fieldset')!;
    const legend = container.querySelector('legend')!;
    const mark = container.querySelector('.fkc-radio-group__mark') as HTMLElement;
    expect(legend.className).toBe('fkc-radio-group__legend legend-class');
    expect(mark.className).toBe('fkc-radio-group__mark mark-class');
    expect(mark.style.opacity).toBe('0.5');
    expect(group.className).not.toContain('legend-class');
    expect(group.className).not.toContain('mark-class');
  });

  it('unstyled drops fkc-* classes but keeps data, ARIA and consumer classes', () => {
    const { container } = render(
      <RadioGroup label="P" options={options} value="basic" error="Bad" unstyled className="app" />
    );
    const group = container.querySelector('fieldset')!;
    expect(group.className).toBe('app');
    // A fieldset already groups its controls; an explicit role is redundant.
    expect(group.hasAttribute('role')).toBe(false);
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.dataset['fkcSize']).toBe('md');
    expect(container.querySelector('.fkc-radio-group__mark')).toBeNull();
    expect(container.querySelector('.fkc-radio-group__legend')).toBeNull();
  });

  it('style lands on the root and color/background feed the component tokens', () => {
    const { container } = render(
      <RadioGroup label="P" options={options} style={{ marginTop: 6 }} color="--brand-ink" background="#fff" />
    );
    const group = container.querySelector('fieldset') as HTMLElement;
    expect(group.style.marginTop).toBe('6px');
    expect(group.style.getPropertyValue('--fkc-radio-group-fg')).toBe('var(--brand-ink)');
    expect(group.style.getPropertyValue('--fkc-radio-group-bg')).toBe('#fff');
  });
});

describe('RadioGroup — render', () => {
  it('fieldset with legend, radio inputs with shared name and parts', () => {
    render(<RadioGroup label="Plan" options={options} value="basic" onChange={() => {}} />);
    expect(screen.getByText('Plan').tagName).toBe('LEGEND');
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios).toHaveLength(3);
    expect(new Set(radios.map((r) => r.name)).size).toBe(1); // shared name
    expect(radios[0]!.className).toContain('fkc-radio-group__field');
    expect(document.querySelector('.fkc-radio-group__option')).toBeTruthy();
    expect(document.querySelector('.fkc-radio-group__mark')).toBeTruthy();
  });

  it('controlled selection reflects in the DOM', () => {
    const { rerender } = render(
      <RadioGroup label="P" options={options} value="basic" onChange={() => {}} />
    );
    expect((screen.getByLabelText('Basic') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Pro') as HTMLInputElement).checked).toBe(false);
    rerender(<RadioGroup label="P" options={options} value="pro" onChange={() => {}} />);
    expect((screen.getByLabelText('Pro') as HTMLInputElement).checked).toBe(true);
  });

  it('uncontrolled: defaultValue starts', () => {
    render(
      <RadioGroup label="P" options={options} defaultValue="pro" onChange={() => {}} />
    );
    expect((screen.getByLabelText('Pro') as HTMLInputElement).checked).toBe(true);
  });

  it('individually disabled option', () => {
    render(<RadioGroup label="P" options={options} value="basic" onChange={() => {}} />);
    expect((screen.getByLabelText('Team') as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText('Basic') as HTMLInputElement).disabled).toBe(false);
  });

  it('forwards the ref to the fieldset', () => {
    const ref = createRef<HTMLFieldSetElement>();
    const { container } = render(
      <RadioGroup ref={ref} label="P" options={options} value="basic" onChange={() => {}} />
    );
    expect(ref.current).toBe(container.querySelector('fieldset'));
  });

  it('accepts a ReactNode legend and ReactNode option labels', () => {
    const { container } = render(
      <RadioGroup
        label={
          <span>
            Custom <strong>legend</strong>
          </span>
        }
        options={[{ value: 'a', label: <em>Option A</em> }, { value: 'b', label: 'Option B' }]}
      />
    );
    const legend = container.querySelector('legend')!;
    expect(legend.querySelector('strong')?.textContent).toBe('legend');
    const first = container.querySelector('input[type="radio"]')!.closest('label')!;
    expect(first.querySelector('em')?.textContent).toBe('Option A');
  });

  it('required uses the shared RequiredMark with its hidden word', () => {
    const { container } = render(
      <RadioGroup label="P" options={options} value="basic" onChange={() => {}} required />
    );
    const legend = container.querySelector('legend')!;
    expect(legend.querySelector('.fkc-form-field__required')?.textContent).toBe('*');
    expect(legend.textContent).toContain('(required)');
  });
});

describe('RadioGroup — selection and aria', () => {
  it('click emits the VALUE (not the event)', () => {
    const onChange = vi.fn();
    render(<RadioGroup label="P" options={options} value="basic" onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Pro'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('pro');
    expect(typeof onChange.mock.calls[0]![0]).toBe('string');
  });

  it('error: aria-invalid + data-fkc-invalid + linked error part', () => {
    render(
      <RadioGroup label="P" options={options} value={undefined} onChange={() => {}} error="Choose" />
    );
    const group = document.querySelector('.fkc-radio-group')!;
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.hasAttribute('data-fkc-invalid')).toBe(true);
    const error = screen.getByText('Choose');
    expect(group.getAttribute('aria-describedby')).toBe(error.id);
  });

  it('group disabled deactivates everything (fieldset disabled)', () => {
    render(
      <RadioGroup label="P" options={options} value="basic" onChange={() => {}} disabled />
    );
    expect(document.querySelector('.fkc-radio-group')!.hasAttribute('data-fkc-disabled')).toBe(true);
    expect((screen.getByLabelText('Basic') as HTMLInputElement).disabled).toBe(true);
  });

  it('no error: neither aria-invalid nor data-fkc-invalid', () => {
    render(<RadioGroup label="P" options={options} value="basic" onChange={() => {}} />);
    const group = document.querySelector('.fkc-radio-group')!;
    expect(group.hasAttribute('aria-invalid')).toBe(false);
    expect(group.hasAttribute('data-fkc-invalid')).toBe(false);
  });
});

describe('RadioGroup — error prop', () => {
  const groupEl = () => document.querySelector('.fkc-radio-group')!;
  const messageEl = () => document.querySelector('.fkc-radio-group__error');

  it('error true: aria-invalid is set, no message element', () => {
    render(<RadioGroup label="P" options={options} value={undefined} onChange={() => {}} error />);
    const group = groupEl();
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(group.hasAttribute('aria-describedby')).toBe(false);
    expect(messageEl()).toBeNull();
  });

  it('errorMessage only: invalid, message shown and referenced by aria-describedby', () => {
    render(
      <RadioGroup
        label="P"
        options={options}
        value={undefined}
        onChange={() => {}}
        errorMessage="Pick one"
      />
    );
    const group = groupEl();
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.hasAttribute('data-fkc-invalid')).toBe(true);
    const message = screen.getByText('Pick one');
    expect(group.getAttribute('aria-describedby')).toBe(message.id);
    expect(message.id).toBeTruthy();
  });

  it('error string only: message shown (unchanged behaviour)', () => {
    render(
      <RadioGroup label="P" options={options} value={undefined} onChange={() => {}} error="Choose" />
    );
    const group = groupEl();
    const message = screen.getByText('Choose');
    expect(group.getAttribute('aria-describedby')).toBe(message.id);
  });

  it('error true plus errorMessage: errorMessage wins', () => {
    render(
      <RadioGroup
        label="P"
        options={options}
        value={undefined}
        onChange={() => {}}
        error
        errorMessage="Choose a plan"
      />
    );
    const message = screen.getByText('Choose a plan');
    expect(groupEl().getAttribute('aria-describedby')).toBe(message.id);
    expect(screen.queryByText('true')).toBeNull();
  });

  it('error={false} with no message: not invalid', () => {
    render(
      <RadioGroup label="P" options={options} value="basic" onChange={() => {}} error={false} />
    );
    const group = groupEl();
    expect(group.hasAttribute('aria-invalid')).toBe(false);
    expect(group.hasAttribute('data-fkc-invalid')).toBe(false);
    expect(messageEl()).toBeNull();
  });
});

describe('RadioGroup — orientation', () => {
  it('horizontal sets data-fkc-orientation="horizontal" on the fieldset', () => {
    render(
      <RadioGroup
        label="P"
        options={options}
        value="basic"
        onChange={() => {}}
        orientation="horizontal"
      />
    );
    expect(document.querySelector('.fkc-radio-group')!.getAttribute('data-fkc-orientation')).toBe(
      'horizontal'
    );
  });

  it('defaults to vertical', () => {
    render(<RadioGroup label="P" options={options} value="basic" onChange={() => {}} />);
    expect(document.querySelector('.fkc-radio-group')!.getAttribute('data-fkc-orientation')).toBe(
      'vertical'
    );
  });
});

describe('RadioGroup — audit fixes', () => {
  it('keeps a caller aria-describedby next to the generated ids and styles a disabled option on its own', () => {
    const { container } = render(
      <RadioGroup label="Plan" aria-describedby="help" hint="Pick one" options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B', disabled: true }]} />
    );
    expect(container.querySelector('fieldset')!.getAttribute('aria-describedby')!.split(' ')[0]).toBe('help');
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'radio-group.css'), 'utf8');
    expect(css).toContain('.fkc-radio-group__option:has(.fkc-radio-group__field:disabled)');
    expect(css).not.toMatch(/2px/);
  });
});
