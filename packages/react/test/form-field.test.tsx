/**
 * Spec tests — FormField (spec/components/FormField.md)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, FormField, Form, FieldGroup, Input, Checkbox } from '../src';

afterEach(cleanup);

describe('FormField — customization contract', () => {
  it('fills undefined props from components.defaults.FormField; props win', () => {
    const { container } = render(
      <ForgeKCProvider
        config={{ components: { defaults: { FormField: { orientation: 'horizontal' } } } }}
      >
        <FormField label="Name">
          <input />
        </FormField>
      </ForgeKCProvider>
    );
    let root = container.querySelector('.fkc-form-field')!;
    expect(root.className).toContain('fkc-form-field--horizontal');

    render(
      <ForgeKCProvider
        config={{ components: { defaults: { FormField: { orientation: 'horizontal' } } } }}
      >
        <FormField label="Name" orientation="vertical">
          <input />
        </FormField>
      </ForgeKCProvider>
    );
    root = document.querySelectorAll('.fkc-form-field')[1]!;
    expect(root.className).not.toContain('fkc-form-field--horizontal');
  });

  it('puts classNames and styles on their part, not on the root', () => {
    const { container } = render(
      <FormField
        label="Name"
        hint="Help"
        error="Bad"
        required
        classNames={{ label: 'label-class', hint: 'hint-class', error: 'error-class', required: 'star-class' }}
        styles={{ hint: { opacity: 0.5 } }}
      >
        <input />
      </FormField>
    );
    const root = container.querySelector('.fkc-form-field')!;
    expect(container.querySelector('label')!.className).toContain('label-class');
    expect(screen.getByText('Help').className).toBe('fkc-form-field__hint hint-class');
    expect((screen.getByText('Help') as HTMLElement).style.opacity).toBe('0.5');
    expect(screen.getByText('Bad').className).toBe('fkc-form-field__error error-class');
    expect(screen.getByText('*').className).toBe('fkc-form-field__required star-class');
    expect(root.className).not.toContain('hint-class');
  });

  it('unstyled drops fkc-* classes but keeps data and the control ARIA', () => {
    const { container } = render(
      <FormField label="Name" hint="Help" error="Bad" unstyled className="app">
        <input />
      </FormField>
    );
    const root = container.querySelector('div')!;
    expect(root.className).toBe('app');
    expect(root.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(container.querySelector('.fkc-form-field__hint')).toBeNull();
    expect(container.querySelector('.fkc-form-field__error')).toBeNull();
    const control = screen.getByLabelText('Name');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('style lands on the root and color/background feed the component tokens', () => {
    const { container } = render(
      <FormField label="Name" style={{ marginTop: 6 }} color="--brand-ink" background="#fff">
        <input />
      </FormField>
    );
    const root = container.querySelector('.fkc-form-field') as HTMLElement;
    expect(root.style.marginTop).toBe('6px');
    expect(root.style.getPropertyValue('--fkc-form-field-fg')).toBe('var(--brand-ink)');
    expect(root.style.getPropertyValue('--fkc-form-field-bg')).toBe('#fff');
  });

  it('sends control attributes to the child and root attributes to the wrapper', () => {
    const { container } = render(
      <FormField label="Name" id="my-id" name="full-name" aria-label="Control" data-testid="wrapper">
        <input />
      </FormField>
    );
    const control = screen.getByLabelText('Name') as HTMLInputElement;
    expect(control.id).toBe('my-id');
    expect(control.name).toBe('full-name');
    expect(control.getAttribute('aria-label')).toBe('Control');
    const wrapper = container.querySelector('[data-testid="wrapper"]') as HTMLElement;
    expect(wrapper.className).toContain('fkc-form-field');
    expect(wrapper.hasAttribute('id')).toBe(false);
    expect(wrapper.hasAttribute('name')).toBe(false);
  });
});

describe('FormField — render-prop (recommended form)', () => {
  it('provides ids, describedBy and invalid; label links by the id', () => {
    let captured: any = null;
    render(
      <FormField label="Email" hint="name@example.com" error="Invalid">
        {(field) => {
          captured = field;
          return <input id={field.id} aria-describedby={field.describedBy} aria-invalid={field.invalid} />;
        }}
      </FormField>
    );
    expect(captured.id).toBeTruthy();
    expect(captured.invalid).toBe(true);
    expect(captured.describedBy).toBe(`${captured.hintId} ${captured.errorId}`);

    const control = screen.getByLabelText(/Email/);
    expect(control.getAttribute('aria-describedby')).toBe(`${captured.hintId} ${captured.errorId}`);
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('name@example.com').id).toBe(captured.hintId);
    expect(screen.getByText('Invalid').id).toBe(captured.errorId);
    expect((screen.getByText(/Email/) as HTMLLabelElement).htmlFor).toBe(captured.id);
  });

  it('no error: describedBy only with hint, invalid false', () => {
    let captured: any = null;
    render(
      <FormField label="Name" hint="Help">
        {(field) => {
          captured = field;
          return <input id={field.id} />;
        }}
      </FormField>
    );
    expect(captured.invalid).toBe(false);
    expect(captured.describedBy).toBe(captured.hintId);
  });
});

describe('FormField — library controls', () => {
  it('marks the Input field aria-invalid when the FormField has an error', () => {
    render(
      <FormField label="Email" error="Enter a valid email">
        <Input />
      </FormField>
    );
    const control = screen.getByLabelText('Email');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toContain(screen.getByText('Enter a valid email').id);
  });

  it('leaves the Input valid without an error', () => {
    render(
      <FormField label="Email">
        <Input />
      </FormField>
    );
    expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBeNull();
  });
});

describe('FormField — single element (clone)', () => {
  it('clones the child with id, aria-describedby and aria-invalid', () => {
    render(
      <FormField label="Username" error="Required">
        <input />
      </FormField>
    );
    const control = screen.getByLabelText('Username');
    expect(control.id).toBeTruthy();
    expect(control.getAttribute('aria-invalid')).toBe('true');
    const ids = control.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain(screen.getByText('Required').id);
  });

  it('no error: no aria-invalid', () => {
    render(
      <FormField label="Free">
        <input />
      </FormField>
    );
    expect(screen.getByLabelText('Free').hasAttribute('aria-invalid')).toBe(false);
  });

  it('does not override the id already set by the child', () => {
    render(
      <FormField label="X" error="E">
        <input id="my-id" />
      </FormField>
    );
    const control = screen.getByLabelText('X');
    expect(control.id).toBe('my-id');
    const ids = control.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain(screen.getByText('E').id); // error stays linked
  });

  it('required: visual marker + sr text + required on the control', () => {
    render(
      <FormField label="Email" required>
        <input />
      </FormField>
    );
    expect(screen.getByText('*').getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText('(required)').className).toContain('fkc-visually-hidden');
    expect((screen.getByLabelText(/Email/) as HTMLInputElement).required).toBe(true);
  });

  it('texts: form.required from the context', () => {
    render(
      <ForgeKCProvider texts={{ 'form.required': '(mandatory)' }}>
        <FormField label="Name" required>
          <input />
        </FormField>
      </ForgeKCProvider>
    );
    expect(screen.getByText('(mandatory)')).toBeTruthy();
  });
});

describe('FormField — required is cloned only onto valid controls', () => {
  it('clones required onto a component child', () => {
    const CustomControl = ({ id, required }: { id?: string; required?: boolean }) => (
      <input id={id} data-required={String(required)} />
    );
    render(
      <FormField label="Custom" required>
        <CustomControl />
      </FormField>
    );
    const control = screen.getByLabelText(/Custom/);
    expect(control.getAttribute('data-required')).toBe('true');
  });

  it('clones required onto native input, select and textarea', () => {
    const { rerender } = render(
      <FormField label="Native" required>
        <input />
      </FormField>
    );
    expect((screen.getByLabelText(/Native/) as HTMLInputElement).required).toBe(true);

    rerender(
      <FormField label="Native" required>
        <select />
      </FormField>
    );
    expect((screen.getByLabelText(/Native/) as HTMLSelectElement).required).toBe(true);

    rerender(
      <FormField label="Native" required>
        <textarea />
      </FormField>
    );
    expect((screen.getByLabelText(/Native/) as HTMLTextAreaElement).required).toBe(true);
  });

  it('uses aria-required instead of required for other host elements', () => {
    render(
      <FormField label="Wrapper" required>
        <div data-testid="host" />
      </FormField>
    );
    const host = screen.getByTestId('host');
    expect(host.hasAttribute('required')).toBe(false);
    expect(host.getAttribute('aria-required')).toBe('true');
  });
});

describe('FormField — states and orientation', () => {
  it('error marks data-fkc-invalid on the root', () => {
    render(
      <FormField label="A" error="Failed">
        <input />
      </FormField>
    );
    expect(document.querySelector('.fkc-form-field')!.hasAttribute('data-fkc-invalid')).toBe(true);
  });

  it('horizontal orientation applied via class', () => {
    render(
      <FormField label="B" orientation="horizontal">
        <input />
      </FormField>
    );
    expect(
      document.querySelector('.fkc-form-field')!.className
    ).toContain('fkc-form-field--horizontal');
  });
});

describe('FormField — boolean error and errorMessage', () => {
  it('error as true: marks invalid and renders no message', () => {
    render(
      <FormField label="Flag" error>
        <input />
      </FormField>
    );
    const control = screen.getByLabelText('Flag');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-form-field')!.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(document.querySelector('.fkc-form-field__error')).toBeNull();
  });

  it('errorMessage only: invalid, message shown and linked by aria-describedby', () => {
    render(
      <FormField label="Only message" errorMessage="Too short">
        <input />
      </FormField>
    );
    const control = screen.getByLabelText('Only message');
    const message = screen.getByText('Too short');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toBe(message.id);
  });

  it('error as a string only: message still shown (backward compatible)', () => {
    render(
      <FormField label="String error" error="Invalid value">
        <input />
      </FormField>
    );
    const control = screen.getByLabelText('String error');
    const message = screen.getByText('Invalid value');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toBe(message.id);
  });

  it('error true plus errorMessage: errorMessage wins as the message', () => {
    render(
      <FormField label="Both" error errorMessage="Message wins">
        <input />
      </FormField>
    );
    const control = screen.getByLabelText('Both');
    const message = screen.getByText('Message wins');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toBe(message.id);
    expect(document.querySelectorAll('.fkc-form-field__error')).toHaveLength(1);
  });

  it('error as false with no message: not invalid', () => {
    render(
      <FormField label="Clean" error={false}>
        <input />
      </FormField>
    );
    const control = screen.getByLabelText('Clean');
    expect(control.hasAttribute('aria-invalid')).toBe(false);
    expect(control.hasAttribute('aria-describedby')).toBe(false);
    expect(document.querySelector('.fkc-form-field')!.hasAttribute('data-fkc-invalid')).toBe(false);
    expect(document.querySelector('.fkc-form-field__error')).toBeNull();
  });
});

describe('FieldGroup — boolean error and errorMessage', () => {
  it('error as true: marks invalid and renders no message', () => {
    render(
      <FieldGroup label="Group flag" error>
        <input />
      </FieldGroup>
    );
    const group = document.querySelector('.fkc-field-group') as HTMLElement;
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(group.hasAttribute('aria-describedby')).toBe(false);
    expect(document.querySelector('.fkc-field-group__error')).toBeNull();
  });

  it('errorMessage only: invalid, message shown and linked by aria-describedby', () => {
    render(
      <FieldGroup label="Group message" errorMessage="Too short">
        <input />
      </FieldGroup>
    );
    const group = document.querySelector('.fkc-field-group') as HTMLElement;
    const message = screen.getByText('Too short');
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.getAttribute('aria-describedby')).toBe(message.id);
    expect(message.className).toContain('fkc-field-group__error');
  });

  it('error as a string only: message still shown (backward compatible)', () => {
    render(
      <FieldGroup label="Group string" error="Invalid group">
        <input />
      </FieldGroup>
    );
    const group = document.querySelector('.fkc-field-group') as HTMLElement;
    const message = screen.getByText('Invalid group');
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.getAttribute('aria-describedby')).toBe(message.id);
  });

  it('error true plus errorMessage: errorMessage wins as the message', () => {
    render(
      <FieldGroup label="Group both" error errorMessage="Group message wins">
        <input />
      </FieldGroup>
    );
    const group = document.querySelector('.fkc-field-group') as HTMLElement;
    const message = screen.getByText('Group message wins');
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.getAttribute('aria-describedby')).toBe(message.id);
    expect(document.querySelectorAll('.fkc-field-group__error')).toHaveLength(1);
  });

  it('error as false with no message: not invalid', () => {
    render(
      <FieldGroup label="Group clean" error={false}>
        <input />
      </FieldGroup>
    );
    const group = document.querySelector('.fkc-field-group') as HTMLElement;
    expect(group.hasAttribute('aria-invalid')).toBe(false);
    expect(group.hasAttribute('aria-describedby')).toBe(false);
    expect(group.hasAttribute('data-fkc-invalid')).toBe(false);
    expect(document.querySelector('.fkc-field-group__error')).toBeNull();
  });
});

describe('FormField — control id association (regression, caught by the T6.13 app)', () => {
  it('Input keeps the FormField id so the label association holds', () => {
    render(
      <FormField label="Project name">
        <Input />
      </FormField>
    );
    const input = screen.getByLabelText('Project name') as HTMLInputElement;
    expect(input.id).toBeTruthy();
    expect(document.querySelector(`label[for="${input.id}"]`)).toBeTruthy();
  });

  it('Input multiline keeps the FormField id so the label association holds', () => {
    render(
      <FormField label="Description">
        <Input multiline />
      </FormField>
    );
    const field = screen.getByLabelText('Description') as HTMLTextAreaElement;
    expect(field.tagName).toBe('TEXTAREA');
    expect(field.id).toBeTruthy();
  });

  it('Checkbox keeps the FormField id so the label association holds', () => {
    render(
      <FormField label="Accept">
        <Checkbox />
      </FormField>
    );
    const box = screen.getByLabelText('Accept') as HTMLInputElement;
    expect(box.type).toBe('checkbox');
    expect(box.id).toBeTruthy();
  });
});

describe('FieldGroup — audit fixes', () => {
  it('keeps a caller aria-describedby and aria-invalid when the group has no error', () => {
    const { container } = render(
      <FieldGroup label="Address" aria-describedby="help" aria-invalid="true">
        <input aria-label="Street" />
      </FieldGroup>
    );
    const group = container.querySelector('fieldset')!;
    expect(group.getAttribute('aria-describedby')).toBe('help');
    expect(group.getAttribute('aria-invalid')).toBe('true');
  });

  it('adds the error message after the caller ids', () => {
    const { container } = render(
      <FieldGroup label="Address" aria-describedby="help" errorMessage="Required">
        <input aria-label="Street" />
      </FieldGroup>
    );
    const ids = container.querySelector('fieldset')!.getAttribute('aria-describedby')!.split(' ');
    expect(ids[0]).toBe('help');
    expect(ids).toHaveLength(2);
  });
});

describe('FormField — audit fixes', () => {
  it('merges the control aria-describedby with the generated hint and error ids', () => {
    const { container } = render(
      <FormField label="Email" hint="We never share it" error="Invalid">
        <input aria-describedby="mine" />
      </FormField>
    );
    const ids = container.querySelector('input')!.getAttribute('aria-describedby')!.split(' ');
    expect(ids[0]).toBe('mine');
    expect(ids.length).toBeGreaterThan(1);
  });

  it('an invalid field stays invalid even when the control passes aria-invalid false', () => {
    const { container } = render(
      <FormField label="Email" error="Invalid">
        <input aria-invalid={false} />
      </FormField>
    );
    expect(container.querySelector('input')!.getAttribute('aria-invalid')).toBe('true');
  });
});
