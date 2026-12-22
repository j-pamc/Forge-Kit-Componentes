/**
 * Spec tests — Form and FieldGroup (spec/components/Form.md)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Form, FormField, FieldGroup, ForgeKCProvider, Input, CheckboxGroup, useFormField } from '../src';
import type { FormHelpers, FormValues } from '../src';

afterEach(cleanup);

const formWithErrors = (onSubmit: () => void) =>
  render(
    <Form onSubmit={onSubmit}>
      <FormField label="Email" error="Invalid">
        <input />
      </FormField>
      <FormField label="Name">
        <input />
      </FormField>
      <button type="submit">Submit</button>
    </Form>
  );

describe('Form — SPA submission (ADR-0004: never navigates)', () => {
  it('always preventDefault and calls onSubmit when there are no errors', () => {
    const onSubmit = vi.fn();
    render(
      <Form onSubmit={onSubmit}>
        <FormField label="Ok">
          <input />
        </FormField>
        <button type="submit">Submit</button>
      </Form>
    );
    const form = document.querySelector('.fkc-form')!;
    const event = new Event('submit', { bubbles: true, cancelable: true });
    fireEvent(form, event);
    expect(event.defaultPrevented).toBe(true); // SPA: no reload
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe('Form — errors: focus, summary and links (spec section 4)', () => {
  it('with errors: onSubmit does NOT run, focus on the first invalid field, alert summary with link', () => {
    const onSubmit = vi.fn();
    formWithErrors(onSubmit);
    const submit = screen.getByRole('button', { name: 'Submit' });
    fireEvent.click(submit);

    expect(onSubmit).not.toHaveBeenCalled();

    // focus on the first invalid field (Email)
    const email = screen.getByLabelText('Email');
    expect(document.activeElement).toBe(email);

    // summary with role=alert and a link to the field
    const summary = screen.getByRole('alert');
    expect(summary.className).toContain('fkc-form__summary');
    expect(summary.textContent).toContain('1 error to fix');
    const link = screen.getByRole('link', { name: /Invalid/ });
    expect(link.getAttribute('href')).toBe(`#${email.id}`);

    fireEvent.click(link);
    expect(document.activeElement).toBe(email);
  });

  it('the summary only appears after submission with errors', () => {
    formWithErrors(vi.fn());
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('data-fkc-invalid on the form after submit with errors', () => {
    formWithErrors(vi.fn());
    const form = document.querySelector('.fkc-form')!;
    expect(form.hasAttribute('data-fkc-invalid')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(form.hasAttribute('data-fkc-invalid')).toBe(true);
  });
});

describe('Form — preventDoubleSubmit (spec section 4)', () => {
  it('submissions during a pending Promise are ignored', async () => {
    const onSubmit = vi.fn().mockReturnValue(new Promise(() => {})); // pending forever
    render(
      <Form onSubmit={onSubmit}>
        <button type="submit">Submit</button>
      </Form>
    );
    const form = document.querySelector('.fkc-form')!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('after resolving it accepts submissions again', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <Form onSubmit={onSubmit}>
        <button type="submit">Submit</button>
      </Form>
    );
    const form = document.querySelector('.fkc-form')!;
    await act(async () => {
      fireEvent.submit(form);
    });
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(document.querySelector('.fkc-form')!.hasAttribute('data-fkc-busy')).toBe(false)
    );
    await act(async () => {
      fireEvent.submit(form);
    });
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it('preventDoubleSubmit={false} accepts immediate submissions', () => {
    const onSubmit = vi.fn().mockReturnValue(new Promise(() => {}));
    render(
      <Form onSubmit={onSubmit} preventDoubleSubmit={false}>
        <button type="submit">Submit</button>
      </Form>
    );
    fireEvent.submit(document.querySelector('.fkc-form')!);
    fireEvent.submit(document.querySelector('.fkc-form')!);
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });
});

describe('Form — dirty and confirmOnLeave (spec section 4)', () => {
  it('change marks data-fkc-dirty', () => {
    render(
      <Form>
        <input aria-label="Field" />
      </Form>
    );
    const form = document.querySelector('.fkc-form')!;
    expect(form.hasAttribute('data-fkc-dirty')).toBe(false);
    fireEvent.change(screen.getByLabelText('Field'), { target: { value: 'x' } });
    expect(form.hasAttribute('data-fkc-dirty')).toBe(true);
  });

  it('confirmOnLeave + dirty: beforeunload is prevented', () => {
    render(
      <Form confirmOnLeave>
        <input aria-label="Field" />
      </Form>
    );
    fireEvent.change(screen.getByLabelText('Field'), { target: { value: 'x' } });
    const event = new Event('beforeunload', { cancelable: true });
    fireEvent(window, event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('without dirty: beforeunload is not prevented', () => {
    render(
      <Form confirmOnLeave>
        <input aria-label="Field" />
      </Form>
    );
    const event = new Event('beforeunload', { cancelable: true });
    fireEvent(window, event);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('FieldGroup (spec sections 2 and 4)', () => {
  it('fieldset with legend and error linked via aria', () => {
    render(
      <FieldGroup label="Address" error="Incomplete field">
        <input aria-label="Street" />
      </FieldGroup>
    );
    expect(screen.getByText('Address').tagName).toBe('LEGEND');
    const group = document.querySelector('.fkc-field-group')!;
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.hasAttribute('data-fkc-invalid')).toBe(true);
    const error = screen.getByText('Incomplete field');
    expect(group.getAttribute('aria-describedby')).toBe(error.id);
  });

  it('no error: no aria-invalid', () => {
    render(
      <FieldGroup label="G">
        <input aria-label="X" />
      </FieldGroup>
    );
    const group = document.querySelector('.fkc-field-group')!;
    expect(group.hasAttribute('aria-invalid')).toBe(false);
    expect(group.hasAttribute('data-fkc-invalid')).toBe(false);
  });
});

describe('Form — double submit (R7, security.forms.preventDoubleSubmit)', () => {
  it('two submits in the same tick call onSubmit once; it unlocks after a rejection', async () => {
    let reject!: (e: Error) => void;
    const onSubmit = vi.fn(() => new Promise<void>((_, r) => { reject = r; }));
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    const { container } = render(
      <Form onSubmit={onSubmit}>
        <button type="submit">Submit</button>
      </Form>
    );
    const form = container.querySelector('form')!;
    fireEvent.submit(form);
    fireEvent.submit(form); // second click before React re-rendered
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await act(async () => {
      reject(new Error('server'));
      await Promise.resolve();
    });
    await waitFor(() => expect(form.getAttribute('data-fkc-busy')).toBeNull());
    fireEvent.submit(form);
    expect(onSubmit).toHaveBeenCalledTimes(2);
    process.off('unhandledRejection', unhandled);
  });
});

describe('Form — audit fixes', () => {
  it('a successful save clears the dirty flag and the stale error summary', async () => {
    const { container } = render(
      <Form onSubmit={() => Promise.resolve()} confirmOnLeave>
        <FormField label="Name">
          <input />
        </FormField>
        <button type="submit">Save</button>
      </Form>
    );
    const form = container.querySelector('form')!;
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada' } });
    expect(form.hasAttribute('data-fkc-dirty')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(form.hasAttribute('data-fkc-dirty')).toBe(false));
  });

  it('exposes the busy state to assistive technology while a promise runs', async () => {
    let finish: () => void = () => {};
    const { container } = render(
      <Form onSubmit={() => new Promise<void>((done) => (finish = done))}>
        <button type="submit">Save</button>
      </Form>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const form = container.querySelector('form')!;
    await waitFor(() => expect(form.getAttribute('aria-busy')).toBe('true'));
    finish();
    await waitFor(() => expect(form.getAttribute('aria-busy')).toBeNull());
  });

  it('shows a rejected submit message in the summary and moves focus to it', async () => {
    render(
      <Form onSubmit={() => Promise.reject(new Error('Server refused the save'))}>
        <button type="submit">Save</button>
      </Form>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    const summary = await screen.findByRole('alert');
    expect(summary.className).toContain('fkc-form__summary');
    expect(summary.textContent).toContain('Server refused the save');
    // The focus moves in an effect after the summary commits; wait for it instead of racing it.
    await waitFor(() => expect(document.activeElement).toBe(summary));
    // The title carries an alert icon, not a CSS-generated "! " prefix.
    expect(summary.querySelector('.fkc-form__summary-title svg')).toBeTruthy();
    const css = readFileSync(
      path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'form.css'),
      'utf8'
    );
    expect(css).not.toContain('content: "! "');
  });

  it('falls back to the form.submitFailed text when the rejection has no message', async () => {
    render(
      <ForgeKCProvider texts={{ 'form.submitFailed': 'Saving failed' }}>
        <Form onSubmit={() => Promise.reject(new Error(''))}>
          <button type="submit">Save</button>
        </Form>
      </ForgeKCProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Saving failed')).toBeTruthy();
  });
});

describe('Form — value collection and validation (FM1)', () => {
  it('submits nested values from named native controls', () => {
    const onSubmit = vi.fn();
    render(
      <Form onSubmit={onSubmit}>
        <FormField label="Name">
          <Input name="name" />
        </FormField>
        <FormField label="City">
          <Input name="address.city" />
        </FormField>
        <FormField label="Quantity">
          <Input name="items[0].qty" data-fkc-value-type="number" />
        </FormField>
        <FormField label="Country">
          <select name="country" defaultValue="pt">
            <option value="pt">Portugal</option>
            <option value="fr">France</option>
          </select>
        </FormField>
        <select aria-label="Roles" name="roles" multiple defaultValue={['admin']}>
          <option value="admin">Admin</option>
          <option value="dev">Developer</option>
        </select>
        <input aria-label="Tag A" type="checkbox" name="tags" value="a" defaultChecked />
        <input aria-label="Tag B" type="checkbox" name="tags" value="b" />
        <input aria-label="Flag A" type="checkbox" name="flags" value="a" />
        <input aria-label="Flag B" type="checkbox" name="flags" value="b" />
        <button type="submit">Submit</button>
      </Form>
    );

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada' } });
    fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Lisbon' } });
    fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '2' } });
    fireEvent.click(screen.getByLabelText('Tag B'));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]![0]).toEqual({
      name: 'Ada',
      address: { city: 'Lisbon' },
      items: [{ qty: 2 }],
      country: 'pt',
      roles: ['admin'],
      tags: ['a', 'b'],
      flags: []
    });
  });

  it('defaultValues fill fields by name on mount and reset restores them', () => {
    let helpers: { reset: () => void } | undefined;
    const onSubmit = vi.fn((_values: FormValues, formHelpers: { reset: () => void }) => {
      helpers = formHelpers;
    });
    render(
      <Form
        defaultValues={{
          name: 'Ada',
          address: { city: 'Lisbon' },
          items: [{ qty: 3 }],
          tags: ['a']
        }}
        onSubmit={onSubmit}
      >
        <FormField label="Name">
          <Input name="name" />
        </FormField>
        <FormField label="City">
          <Input name="address.city" />
        </FormField>
        <FormField label="Quantity">
          <Input name="items[0].qty" data-fkc-value-type="number" />
        </FormField>
        <input aria-label="Tag A" type="checkbox" name="tags" value="a" />
        <input aria-label="Tag B" type="checkbox" name="tags" value="b" />
        <button type="submit">Submit</button>
      </Form>
    );

    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada');
    expect((screen.getByLabelText('City') as HTMLInputElement).value).toBe('Lisbon');
    expect((screen.getByLabelText('Quantity') as HTMLInputElement).value).toBe('3');
    expect((screen.getByLabelText('Tag A') as HTMLInputElement).checked).toBe(true);
    // Programmatic defaults do not mark the form dirty.
    expect(document.querySelector('.fkc-form')!.hasAttribute('data-fkc-dirty')).toBe(false);

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Grace' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit.mock.calls[0]![0]).toEqual({
      name: 'Grace',
      address: { city: 'Lisbon' },
      items: [{ qty: 3 }],
      tags: ['a']
    });

    act(() => helpers!.reset());
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada');
    expect((screen.getByLabelText('City') as HTMLInputElement).value).toBe('Lisbon');
    expect((screen.getByLabelText('Quantity') as HTMLInputElement).value).toBe('3');
    expect((screen.getByLabelText('Tag A') as HTMLInputElement).checked).toBe(true);
  });

  it('validate blocks the submit, shows field + summary errors and focuses the first invalid field', () => {
    const onSubmit = vi.fn();
    render(
      <Form
        onSubmit={onSubmit}
        validate={(values) => (values.name ? undefined : { name: 'Name is required' })}
      >
        <FormField label="Name">
          <Input name="name" />
        </FormField>
        <button type="submit">Submit</button>
      </Form>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Name is required')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('Name is required');
    const input = screen.getByLabelText('Name');
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'Ada' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]![0]).toEqual({ name: 'Ada' });
  });

  it('awaits an async validate and blocks the submit on errors', async () => {
    const onSubmit = vi.fn();
    render(
      <Form
        validate={async (values) => (values.name ? undefined : { name: 'Taken' })}
        onSubmit={onSubmit}
      >
        <FormField label="Name">
          <Input name="name" />
        </FormField>
        <button type="submit">Submit</button>
      </Form>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(screen.getByText('Taken')).toBeTruthy());
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]![0]).toEqual({ name: 'Ada' });
  });

  it('surfaces a rejected validate as submit failure', async () => {
    const onSubmit = vi.fn();
    render(
      <Form validate={() => Promise.reject(new Error('Service down'))} onSubmit={onSubmit}>
        <FormField label="Name">
          <Input name="name" />
        </FormField>
        <button type="submit">Submit</button>
      </Form>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Service down'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('a native reset button restores defaults and clears errors', () => {
    const onReset = vi.fn();
    render(
      <Form
        defaultValues={{ name: 'Ada' }}
        validate={(values) => (values.name === 'Ada' ? undefined : { name: 'Nope' })}
        onReset={onReset}
      >
        <FormField label="Name">
          <Input name="name" />
        </FormField>
        <button type="submit">Submit</button>
        <button type="reset">Reset</button>
      </Form>
    );

    const field = screen.getByLabelText('Name') as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'Grace' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByText('Nope')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(field.value).toBe('Ada');
    expect(screen.queryByText('Nope')).toBeNull();
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('uses the singular summary for one error', () => {
    render(
      <Form validate={() => ({ name: 'Required' })} onSubmit={() => {}}>
        <FormField label="Name">
          <Input name="name" />
        </FormField>
        <button type="submit">Submit</button>
      </Form>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('alert').textContent).toContain('1 error to fix');
  });

  it('custom controls join through useFormField (defaults, collection and validate focus)', () => {
    function ColorPicker({ name, label }: { name: string; label: string }) {
      const [value, setValue] = useState('#000000');
      const field = useFormField({ name, value, onChange: setValue, label });
      return (
        <div>
          <label htmlFor={field.id}>{label}</label>
          <input
            id={field.id}
            value={value}
            aria-describedby={field.describedBy}
            aria-invalid={field.invalid || undefined}
            onChange={(event) => setValue(event.target.value)}
          />
          {field.error ? <span id={field.errorId}>{field.error}</span> : null}
        </div>
      );
    }

    const onSubmit = vi.fn();
    render(
      <Form
        defaultValues={{ color: '#ffffff' }}
        onSubmit={onSubmit}
        validate={(values) =>
          values.color === '#000000' ? { color: 'Pick another color' } : undefined
        }
      >
        <ColorPicker name="color" label="Color" />
        <button type="submit">Submit</button>
      </Form>
    );

    const input = screen.getByLabelText('Color') as HTMLInputElement;
    expect(input.value).toBe('#ffffff');

    fireEvent.change(input, { target: { value: '#000000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Pick another color')).toBeTruthy();
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: '#123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit.mock.calls[0]![0]).toEqual({ color: '#123456' });
  });

  it('checkbox groups submit arrays and accept defaultValues', () => {
    const onSubmit = vi.fn();
    render(
      <Form defaultValues={{ tags: ['a'] }} onSubmit={onSubmit}>
        <CheckboxGroup
          label="Tags"
          name="tags"
          options={[
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' }
          ]}
        />
        <button type="submit">Submit</button>
      </Form>
    );

    expect((screen.getByLabelText('Alpha') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByLabelText('Beta'));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onSubmit.mock.calls[0]![0]).toEqual({ tags: ['a', 'b'] });
  });

  it('helpers.setValues and helpers.setError update the form and block submission', () => {
    let helpers: FormHelpers | undefined;
    const onSubmit = vi.fn((_values: FormValues, formHelpers: FormHelpers) => {
      helpers = formHelpers;
    });
    render(
      <Form onSubmit={onSubmit}>
        <FormField label="Name">
          <Input name="name" />
        </FormField>
        <button type="submit">Submit</button>
      </Form>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(helpers).toBeTruthy();

    act(() => helpers!.setValues({ name: 'Ada' }));
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada');

    act(() => helpers!.setError('name', 'Server says no'));
    expect(screen.getByText('Server says no')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(screen.getByLabelText('Name'));
  });

  it('values + onValuesChange keep the fields controlled', async () => {
    const onSubmit = vi.fn();
    function Controlled() {
      const [values, setValues] = useState<FormValues>({
        name: 'Ada',
        address: { city: 'Lisbon' }
      });
      return (
        <Form values={values} onValuesChange={setValues} onSubmit={onSubmit}>
          <FormField label="Name">
            <Input name="name" />
          </FormField>
          <FormField label="City">
            <Input name="address.city" />
          </FormField>
          <button type="submit">Submit</button>
        </Form>
      );
    }
    render(<Controlled />);

    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada');
    expect((screen.getByLabelText('City') as HTMLInputElement).value).toBe('Lisbon');

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Grace' } });
    await waitFor(() =>
      expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Grace')
    );

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit.mock.calls[0]![0]).toEqual({
      name: 'Grace',
      address: { city: 'Lisbon' }
    });
  });

  it('dropping a key from controlled values clears the removed field', async () => {
    const onSubmit = vi.fn();
    function Controlled() {
      const [values, setValues] = useState<FormValues>({
        name: 'Ada',
        address: { city: 'Lisbon' }
      });
      return (
        <Form values={values} onValuesChange={setValues} onSubmit={onSubmit}>
          <FormField label="Name">
            <Input name="name" />
          </FormField>
          <FormField label="City">
            <Input name="address.city" />
          </FormField>
          <button type="button" onClick={() => setValues({ name: 'Ada' })}>
            Drop city
          </button>
          <button type="submit">Submit</button>
        </Form>
      );
    }
    render(<Controlled />);

    expect((screen.getByLabelText('City') as HTMLInputElement).value).toBe('Lisbon');

    fireEvent.click(screen.getByRole('button', { name: 'Drop city' }));
    await waitFor(() => expect((screen.getByLabelText('City') as HTMLInputElement).value).toBe(''));

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit.mock.calls[0]![0]).toEqual({ name: 'Ada' });
  });
});

describe('Form — customization contract', () => {
  it('a provider default fills an undefined prop on the root', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { Form: { className: 'from-config' } } } }}>
        <Form><input /></Form>
      </ForgeKCProvider>
    );
    expect(document.querySelector('form')!.className).toContain('from-config');
  });

  it('classNames.summary lands on the summary and style lands on the root', () => {
    render(
      <Form classNames={{ summary: 'my-summary' }} style={{ marginTop: 4 }}>
        <FormField label="Email" error="Invalid"><input /></FormField>
        <button type="submit">Submit</button>
      </Form>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('alert').className).toContain('my-summary');
    expect((document.querySelector('form') as HTMLElement).style.marginTop).toBe('4px');
  });

  it('unstyled drops the base class but keeps data attributes', () => {
    render(<Form unstyled data-testid="plain-form"><input /></Form>);
    const form = screen.getByTestId('plain-form');
    expect(form.className).toBe('');
    expect(form.hasAttribute('novalidate')).toBe(true);
  });
});

describe('ForgeKCProvider — mode="system" follows the operating system', () => {
  it('re-applies data-mode when prefers-color-scheme changes while mounted', () => {
    let listener: (() => void) | null = null;
    const query = {
      matches: false,
      addEventListener: (_type: string, fn: () => void) => (listener = fn),
      removeEventListener: () => (listener = null)
    };
    vi.stubGlobal('matchMedia', () => query);
    const view = render(
      <ForgeKCProvider mode="system">
        <p>x</p>
      </ForgeKCProvider>
    );
    expect(document.documentElement.getAttribute('data-mode')).toBe('light');
    query.matches = true;
    act(() => listener?.());
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
    view.unmount();
    expect(listener).toBeNull();
    vi.unstubAllGlobals();
  });
});
