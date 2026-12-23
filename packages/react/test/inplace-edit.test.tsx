/**
 * Spec tests — InplaceEdit (spec/components/InplaceEdit.md; contract: src/InplaceEdit/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { ForgeKCProvider, InplaceEdit } from '../src';

afterEach(cleanup);

const display = () => screen.getByRole('button', { name: /Edit Project name$/ });

describe('InplaceEdit — display mode (spec section 3.1)', () => {
  it('shows the value in a button named Edit <label>', () => {
    render(<InplaceEdit label="Project name" defaultValue="Apollo" />);
    const button = display();
    expect(button.getAttribute('type')).toBe('button');
    expect(screen.getByText('Apollo').className).toContain('fkc-inplace-edit__value');
  });

  it('shows the placeholder when there is no value', () => {
    render(<InplaceEdit label="Project name" placeholder="Set a project name" />);
    const value = screen.getByText('Set a project name');
    expect(value.className).toContain('fkc-inplace-edit__value');
    expect(value.hasAttribute('data-fkc-empty')).toBe(true);
  });

  it('click enters edit mode and focuses the input with the text selected', () => {
    render(<InplaceEdit label="Project name" defaultValue="Apollo" />);
    fireEvent.click(display());
    const field = screen.getByRole('textbox', { name: 'Project name' }) as HTMLInputElement;
    expect(field.value).toBe('Apollo');
    expect(field).toBe(document.activeElement);
    expect(field.selectionStart).toBe(0);
    expect(field.selectionEnd).toBe('Apollo'.length);
  });

  it('Enter and F2 enter edit mode from the display button', () => {
    const { unmount } = render(<InplaceEdit label="Project name" defaultValue="Apollo" />);
    fireEvent.keyDown(display(), { key: 'Enter' });
    expect(screen.getByRole('textbox', { name: 'Project name' })).toBeTruthy();
    unmount();

    render(<InplaceEdit label="Project name" defaultValue="Apollo" />);
    fireEvent.keyDown(display(), { key: 'F2' });
    expect(screen.getByRole('textbox', { name: 'Project name' })).toBeTruthy();
  });

  it('disabled prevents entering edit mode', () => {
    const onChange = vi.fn();
    render(
      <InplaceEdit label="Project name" defaultValue="Apollo" disabled onChange={onChange} />
    );
    const button = display();
    expect((button as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(button);
    fireEvent.keyDown(button, { key: 'F2' });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('click, Enter and F2 all focus the field and select the whole value', () => {
    const activate = (button: HTMLElement, key?: string) => {
      if (key) fireEvent.keyDown(button, { key });
      else fireEvent.click(button);
    };
    for (const key of [undefined, 'Enter', 'F2']) {
      const { unmount } = render(<InplaceEdit label="Project name" defaultValue="Apollo" />);
      activate(display(), key);
      const field = screen.getByRole('textbox', { name: 'Project name' }) as HTMLInputElement;
      expect(field).toBe(document.activeElement);
      expect(field.selectionStart).toBe(0);
      expect(field.selectionEnd).toBe('Apollo'.length);
      unmount();
    }
  });
});

describe('InplaceEdit — confirm and cancel (spec section 3.2)', () => {
  it('Enter confirms, calls onChange with the value and updates the display', () => {
    const onChange = vi.fn();
    render(<InplaceEdit label="Project name" defaultValue="Apollo" onChange={onChange} />);
    fireEvent.click(display());
    const field = screen.getByRole('textbox', { name: 'Project name' });
    fireEvent.change(field, { target: { value: 'Zeus' } });
    fireEvent.keyDown(field, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('Zeus');
    expect(screen.getByText('Zeus')).toBeTruthy();
    expect(display()).toBe(document.activeElement);
  });

  it('Ctrl+Enter confirms a multiline value; a plain Enter does not', () => {
    const onChange = vi.fn();
    render(
      <InplaceEdit
        label="Project name"
        defaultValue="Apollo"
        multiline
        onChange={onChange}
      />
    );
    fireEvent.click(display());
    const field = screen.getByRole('textbox', { name: 'Project name' });
    fireEvent.change(field, { target: { value: 'First line' } });

    fireEvent.keyDown(field, { key: 'Enter' });
    expect(screen.getByRole('textbox', { name: 'Project name' })).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true });
    expect(onChange).toHaveBeenCalledWith('First line');
    expect(screen.getByText('First line')).toBeTruthy();
  });

  it('Escape cancels, restores the previous value and calls onCancel', () => {
    const onChange = vi.fn();
    const onCancel = vi.fn();
    render(
      <InplaceEdit
        label="Project name"
        defaultValue="Apollo"
        onChange={onChange}
        onCancel={onCancel}
      />
    );
    fireEvent.click(display());
    const field = screen.getByRole('textbox', { name: 'Project name' });
    fireEvent.change(field, { target: { value: 'Discarded' } });
    fireEvent.keyDown(field, { key: 'Escape' });

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Apollo')).toBeTruthy();
    expect(screen.queryByText('Discarded')).toBeNull();
    expect(display()).toBe(document.activeElement);
  });

  it('blur confirms the current value', () => {
    const onChange = vi.fn();
    render(<InplaceEdit label="Project name" defaultValue="Apollo" onChange={onChange} />);
    fireEvent.click(display());
    const field = screen.getByRole('textbox', { name: 'Project name' });
    fireEvent.change(field, { target: { value: 'Hera' } });
    fireEvent.blur(field);

    expect(onChange).toHaveBeenCalledWith('Hera');
    expect(screen.getByText('Hera')).toBeTruthy();
  });

  it('saveOnBlur={false} cancels on blur, restores the value and calls onCancel', () => {
    const onChange = vi.fn();
    const onCancel = vi.fn();
    render(
      <InplaceEdit
        label="Project name"
        defaultValue="Apollo"
        saveOnBlur={false}
        onChange={onChange}
        onCancel={onCancel}
      />
    );
    fireEvent.click(display());
    const field = screen.getByRole('textbox', { name: 'Project name' });
    fireEvent.change(field, { target: { value: 'Discarded' } });
    fireEvent.blur(field);

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Apollo')).toBeTruthy();
    expect(screen.queryByText('Discarded')).toBeNull();
    expect(display()).toBe(document.activeElement);
  });

  it('a controlled value updates the view', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <InplaceEdit label="Project name" value="Apollo" onChange={onChange} />
    );
    expect(screen.getByText('Apollo')).toBeTruthy();

    rerender(<InplaceEdit label="Project name" value="Zeus" onChange={onChange} />);
    expect(screen.getByText('Zeus')).toBeTruthy();
    expect(screen.queryByText('Apollo')).toBeNull();
  });

  it('a controlled value change while editing updates the field', () => {
    const onChange = vi.fn();
    const element = (value: string) => (
      <InplaceEdit label="Project name" value={value} onChange={onChange} />
    );
    const { rerender } = render(element('Apollo'));
    fireEvent.click(display());
    expect((screen.getByRole('textbox', { name: 'Project name' }) as HTMLInputElement).value).toBe(
      'Apollo'
    );

    rerender(element('Zeus'));
    expect((screen.getByRole('textbox', { name: 'Project name' }) as HTMLInputElement).value).toBe(
      'Zeus'
    );
  });
});

describe('InplaceEdit — validation (spec section 3.2)', () => {
  it('a string rejection keeps edit mode and shows the reason with the error convention', () => {
    const onChange = vi.fn();
    render(
      <InplaceEdit
        label="Project name"
        defaultValue="Apollo"
        validate={(value) => (value.length < 3 ? 'Use at least three characters' : true)}
        onChange={onChange}
      />
    );
    fireEvent.click(display());
    const field = screen.getByRole('textbox', { name: 'Project name' });
    fireEvent.change(field, { target: { value: 'A' } });
    fireEvent.keyDown(field, { key: 'Enter' });

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Project name' })).toBeTruthy();
    const error = screen.getByRole('alert');
    expect(error.textContent).toBe('Use at least three characters');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.getAttribute('aria-describedby')).toBe(error.id);

    fireEvent.change(field, { target: { value: 'Apollo II' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('Apollo II');
    expect(screen.getByText('Apollo II')).toBeTruthy();
  });

  it('a false rejection uses the registered invalid text', () => {
    render(
      <InplaceEdit
        label="Project name"
        defaultValue="Apollo"
        validate={() => false}
        onChange={() => {}}
      />
    );
    fireEvent.click(display());
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Project name' }), { key: 'Enter' });
    expect(screen.getByRole('alert').textContent).toBe('Invalid value');
  });

  it('a rejection on blur keeps edit mode and returns focus to the field', () => {
    const onChange = vi.fn();
    render(
      <InplaceEdit
        label="Project name"
        defaultValue="Apollo"
        validate={(value) => (value.length < 3 ? 'Use at least three characters' : true)}
        onChange={onChange}
      />
    );
    fireEvent.click(display());
    const field = screen.getByRole('textbox', { name: 'Project name' }) as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'A' } });
    act(() => field.blur()); // a real blur: jsdom moves focus to body

    expect(onChange).not.toHaveBeenCalled();
    expect(field).toBe(document.activeElement);
    expect(screen.getByRole('textbox', { name: 'Project name' })).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toBe('Use at least three characters');
  });

  it('error and errorMessage mark the display as invalid and show the message', () => {
    render(<InplaceEdit label="Project name" defaultValue="Apollo" error="Name is required" />);
    expect(display().getAttribute('aria-invalid')).toBe('true');
    expect(display().getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);
    expect(screen.getByRole('alert').textContent).toBe('Name is required');
  });
});

describe('InplaceEdit — announcements and IME (spec sections 3.3 and 3.4)', () => {
  it('announces entering, confirming and canceling through a polite live region', () => {
    render(<InplaceEdit label="Project name" defaultValue="Apollo" onCancel={() => {}} />);
    fireEvent.click(display());
    expect(screen.getByRole('status').textContent).toBe('Editing Project name');

    const field = screen.getByRole('textbox', { name: 'Project name' });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(screen.getByRole('status').textContent).toBe('Project name saved');

    fireEvent.click(display());
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Project name' }), { key: 'Escape' });
    expect(screen.getByRole('status').textContent).toBe('Edit canceled');
  });

  it('IME composition does not confirm or cancel', () => {
    const onChange = vi.fn();
    const onCancel = vi.fn();
    render(
      <InplaceEdit
        label="Project name"
        defaultValue="Apollo"
        onChange={onChange}
        onCancel={onCancel}
      />
    );
    fireEvent.click(display());
    const field = screen.getByRole('textbox', { name: 'Project name' });

    fireEvent.compositionStart(field);
    fireEvent.keyDown(field, { key: 'Enter' });
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(screen.getByRole('textbox', { name: 'Project name' })).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();

    fireEvent.compositionEnd(field);
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('texts change the accessible name through the provider', () => {
    render(
      <ForgeKCProvider texts={{ 'inplaceEdit.edit': 'Change {label}' }}>
        <InplaceEdit label="Project name" defaultValue="Apollo" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: /Change Project name$/ })).toBeTruthy();
  });
});

describe('InplaceEdit — audit fixes', () => {
  it('an unchanged draft is not a save: no onChange on Enter or blur', () => {
    const onChange = vi.fn();
    render(<InplaceEdit label="Project name" defaultValue="Apollo" onChange={onChange} />);
    fireEvent.click(display());
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Project name' }), { key: 'Enter' });
    fireEvent.click(display());
    fireEvent.blur(screen.getByRole('textbox', { name: 'Project name' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('a blur toward another control does not pull focus back to the display button', () => {
    const other = document.createElement('input');
    document.body.appendChild(other);
    render(<InplaceEdit label="Project name" defaultValue="Apollo" onChange={() => {}} />);
    fireEvent.click(display());
    const field = screen.getByRole('textbox', { name: 'Project name' });
    fireEvent.change(field, { target: { value: 'Zeus' } });
    other.focus();
    fireEvent.blur(field, { relatedTarget: other });
    expect(document.activeElement).toBe(other);
    other.remove();
  });

  it('edits through the library Input (also when multiline) with a frameless field class', () => {
    const { unmount } = render(<InplaceEdit label="Project name" defaultValue="Apollo" />);
    fireEvent.click(display());
    const input = screen.getByRole('textbox', { name: 'Project name' });
    expect(input.className).toContain('fkc-input__field');
    expect(input.className).toContain('fkc-inplace-edit__field--frameless');
    unmount();

    render(<InplaceEdit label="Project name" defaultValue="Apollo" multiline />);
    fireEvent.click(display());
    const textarea = screen.getByRole('textbox', { name: 'Project name' });
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea.className).toContain('fkc-input__field');
    expect(textarea.className).toContain('fkc-input__field--area');
    expect(textarea.className).toContain('fkc-inplace-edit__field--frameless');
  });

  it('an empty error string is not invalid', () => {
    render(<InplaceEdit label="Project name" defaultValue="Apollo" error="" />);
    expect(display().getAttribute('aria-invalid')).toBeNull();
    expect(
      document.querySelector('.fkc-inplace-edit')?.hasAttribute('data-fkc-invalid')
    ).toBe(false);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('the editor shows the placeholder when the value is empty', () => {
    render(<InplaceEdit label="Project name" placeholder="Set a project name" />);
    fireEvent.click(display());
    const field = screen.getByRole('textbox', { name: 'Project name' }) as HTMLInputElement;
    expect(field.value).toBe('');
    expect(field.placeholder).toBe('Set a project name');
  });

  it('the view and the editor share padding, font and minimum size (no layout jump)', () => {
    const css = readFileSync(
      path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'inplace-edit.css'),
      'utf8'
    );
    // The Input frame must not add a second padding/border around the frameless field.
    expect(css).toContain('.fkc-inplace-edit__editor .fkc-input__wrap');
    expect(css).toContain('padding-inline: 0');
    expect(css).toContain('border-width: 0');
    // The frameless field keeps the display's box: same 1px stroke, size and font.
    expect(css).toContain('.fkc-inplace-edit .fkc-inplace-edit__field--frameless');
    expect(css).toContain('border: var(--fkc-stroke-1) solid transparent');
    expect(css).toContain('--_font-size: var(--fkc-text-sm)');
    expect(css).toContain('--_min-h: var(--fkc-control-h-md)');
    expect(css).toContain('font-size: var(--fkc-inplace-edit-font-size, var(--_font-size))');
    expect(css).toContain('min-block-size: max(var(--fkc-inplace-edit-min-h, var(--_min-h)), var(--fkc-hit-min))');
  });
});

describe('InplaceEdit — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { InplaceEdit: { disabled: true } } } }}>
        <InplaceEdit label="Project name" defaultValue="Apollo" />
      </ForgeKCProvider>
    );
    expect((display() as HTMLButtonElement).disabled).toBe(true);
  });

  it('classNames.value and classNames.field land on their parts; style lands on the root', () => {
    const { container } = render(
      <InplaceEdit
        label="Project name"
        defaultValue="Apollo"
        classNames={{ value: 'my-value', field: 'my-field' }}
        style={{ marginTop: 4 }}
      />
    );
    expect(screen.getByText('Apollo').className).toContain('my-value');
    expect((container.firstElementChild as HTMLElement).style.marginTop).toBe('4px');
    fireEvent.click(display());
    expect(screen.getByRole('textbox', { name: 'Project name' }).className).toContain('my-field');
  });

  it('unstyled drops the base class but keeps data-* and ARIA', () => {
    const { container } = render(<InplaceEdit unstyled label="Project name" defaultValue="Apollo" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('');
    expect(root.hasAttribute('data-fkc-editing')).toBe(false);
    expect(display().getAttribute('aria-label')).toBe('Apollo, Edit Project name');
  });
});
