/**
 * Spec tests — Textarea (spec/components/Textarea.md; contract: src/Textarea/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Textarea } from '../src';

afterEach(cleanup);

describe('Textarea — render', () => {
  it('native textarea, rows, class and linked label', () => {
    render(<Textarea label="Message" rows={4} />);
    const field = screen.getByLabelText('Message') as HTMLTextAreaElement;
    expect(field.tagName).toBe('TEXTAREA');
    expect(field.rows).toBe(4);
    expect(field.className).toContain('fkc-input__field');
    expect(document.querySelector('.fkc-textarea')!.getAttribute('data-fkc-size')).toBe('md');
    expect((screen.getByText('Message') as HTMLLabelElement).htmlFor).toBe(field.id);
  });

  it('controlled: onChange receives the value', () => {
    const onChange = vi.fn();
    render(<Textarea label="C" value="hello" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('C'), { target: { value: 'hello world' } });
    expect(onChange).toHaveBeenCalledWith('hello world');
  });

  it('maxLength set on the DOM and resize=false applied', () => {
    render(<Textarea label="R" maxLength={20} resize={false} />);
    const field = screen.getByLabelText('R') as HTMLTextAreaElement;
    expect(field.getAttribute('maxlength')).toBe('20');
    expect(field.className).toContain('fkc-input__field--no-resize');
  });

  it('autoResize and maxRows flagged via class', () => {
    render(<Textarea label="A" autoResize maxRows={8} />);
    expect(
      (screen.getByLabelText('A') as HTMLTextAreaElement).className
    ).toContain('fkc-input__field--auto');
  });

  it('disabled + data-fkc-disabled', () => {
    render(<Textarea label="D" disabled />);
    expect((screen.getByLabelText('D') as HTMLTextAreaElement).disabled).toBe(true);
    expect(
      document.querySelector('.fkc-textarea')!.hasAttribute('data-fkc-disabled')
    ).toBe(true);
  });
});

describe('Textarea — error and aria (spec section 4)', () => {
  it('hint/error via aria-describedby, aria-invalid + data-fkc-invalid', () => {
    render(<Textarea label="M" hint="Hint" error="Too long" />);
    const field = screen.getByLabelText('M');
    const ids = field.getAttribute('aria-describedby')!.split(' ');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-textarea')!.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(ids).toContain(screen.getByText('Hint').id);
    expect(ids).toContain(screen.getByText('Too long').id);
  });
});

describe('Textarea — error prop contract', () => {
  it('error={true}: invalid with no message element', () => {
    render(<Textarea label="B" error={true} />);
    const field = screen.getByLabelText('B');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-textarea')!.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(document.querySelector('.fkc-input__error')).toBeNull();
    expect(field.hasAttribute('aria-describedby')).toBe(false);
  });

  it('errorMessage only: invalid, message shown and described', () => {
    render(<Textarea label="EM" errorMessage="Required" />);
    const field = screen.getByLabelText('EM');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-textarea')!.hasAttribute('data-fkc-invalid')).toBe(true);
    const message = screen.getByText('Required');
    expect(message.className).toContain('fkc-input__error');
    expect(field.getAttribute('aria-describedby')).toContain(message.id);
  });

  it('error string only: message shown (backward compatible)', () => {
    render(<Textarea label="ES" error="Too long" />);
    const field = screen.getByLabelText('ES');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    const message = screen.getByText('Too long');
    expect(message.className).toContain('fkc-input__error');
    expect(field.getAttribute('aria-describedby')).toContain(message.id);
  });

  it('error={true} plus errorMessage: errorMessage wins', () => {
    render(<Textarea label="EW" error={true} errorMessage="Fix this" />);
    expect(screen.getByText('Fix this').className).toContain('fkc-input__error');
    expect(document.querySelectorAll('.fkc-input__error')).toHaveLength(1);
  });

  it('error={false} with no message: not invalid', () => {
    render(<Textarea label="OK" error={false} />);
    const field = screen.getByLabelText('OK');
    expect(field.hasAttribute('aria-invalid')).toBe(false);
    expect(document.querySelector('.fkc-textarea')!.hasAttribute('data-fkc-invalid')).toBe(false);
    expect(document.querySelector('.fkc-input__error')).toBeNull();
  });
});

describe('Textarea — counter (spec section 4)', () => {
  it('showCount with maxLength: {count}/{max}', () => {
    render(<Textarea label="N" showCount maxLength={20} value="abc" onChange={() => {}} />);
    expect(screen.getByText('3/20').className).toContain('fkc-input__count');
  });

  it('texts: textarea.count from the context', () => {
    render(
      <ForgeKCProvider texts={{ 'textarea.count': '{count} of {max}' }}>
        <Textarea label="N" showCount maxLength={10} value="a" onChange={() => {}} />
      </ForgeKCProvider>
    );
    expect(screen.getByText('1 of 10')).toBeTruthy();
  });
});

describe('Textarea — audit fixes', () => {
  it('keeps a caller aria-describedby and marks a read-only field', () => {
    const { container } = render(<Textarea label="Notes" aria-describedby="help" hint="Be brief" readOnly defaultValue="x" />);
    const field = container.querySelector('textarea')!;
    expect(field.getAttribute('aria-describedby')!.split(' ')[0]).toBe('help');
    expect(container.querySelector('.fkc-textarea')!.hasAttribute('data-fkc-readonly')).toBe(true);
  });

  it('emits data-fkc-count and gives the warning counter a warning colour', () => {
    render(<Textarea label="N" showCount maxLength={4} value="abcd" onChange={() => {}} />);
    const root = document.querySelector('.fkc-textarea') as HTMLElement;
    expect(root.getAttribute('data-fkc-state')).toBe('warning');
    expect(root.getAttribute('data-fkc-count')).toBe('4');
    expect((document.querySelector('.fkc-input__count') as HTMLElement).getAttribute('data-fkc-count')).toBe('4');
    expect((document.querySelector('.fkc-input__count') as HTMLElement).textContent).toBe('4/4');

    const css = readFileSync(
      path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'input.css'),
      'utf8'
    );
    expect(css).toMatch(
      /\.fkc-input\[data-fkc-state="warning"\] \.fkc-input__count \{[^}]*--fkc-input-count-warning/
    );
  });
});

describe('Textarea — customization contract', () => {
  it('applies props from components.defaults.Textarea and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Textarea: { size: 'lg', rows: 6 } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Textarea label="A" />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-textarea')!.getAttribute('data-fkc-size')).toBe('lg');
    expect((screen.getByLabelText('A') as HTMLTextAreaElement).rows).toBe(6);
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Textarea label="B" size="sm" rows={2} />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-textarea')!.getAttribute('data-fkc-size')).toBe('sm');
    expect((screen.getByLabelText('B') as HTMLTextAreaElement).rows).toBe(2);
  });

  it('puts classNames.root on the root and classNames.field on the control', () => {
    render(
      <Textarea
        label="A"
        className="root-class"
        classNames={{ root: 'named-root', field: 'field-class' }}
      />
    );
    const root = document.querySelector('.fkc-textarea') as HTMLElement;
    expect(root.className).toBe('fkc-input named-root fkc-textarea root-class');
    expect((screen.getByLabelText('A') as HTMLTextAreaElement).className).toBe(
      'fkc-input__field fkc-textarea__field field-class fkc-input__field--area fkc-input__field--no-resize'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data-* and consumer classes', () => {
    render(
      <Textarea label="A" unstyled className="app-textarea" classNames={{ field: 'app-field' }} />
    );
    const root = document.querySelector('div.app-textarea') as HTMLElement;
    expect(root.className).toBe('app-textarea');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    const field = screen.getByLabelText('A') as HTMLTextAreaElement;
    expect(field.className).toBe('app-field');
    expect(field.className).not.toContain('fkc-textarea');
  });

  it('puts style and the remaining DOM props on the root, styles.field on the control', () => {
    render(
      <Textarea
        label="A"
        data-testid="textarea-root"
        style={{ width: '12rem' }}
        styles={{ field: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('textarea-root') as HTMLElement;
    const field = screen.getByLabelText('A') as HTMLTextAreaElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(field.style.color).toBe('red');
    expect(field.style.width).toBe('');
  });

  it('feeds color and background into the component tokens', () => {
    render(<Textarea label="A" color="#111111" background="--brand-bg" />);
    const root = document.querySelector('.fkc-textarea') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-input-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-input-bg')).toBe('var(--brand-bg)');
  });
});

describe('Textarea — deprecated alias', () => {
  it('forwards to the multiline mode of Input and keeps the legacy root class', () => {
    render(<Textarea label="Notes" rows={5} name="notes" hint="Be brief" />);
    const field = screen.getByLabelText('Notes') as HTMLTextAreaElement;
    expect(field.tagName).toBe('TEXTAREA');
    expect(field.rows).toBe(5);
    expect(field.name).toBe('notes');
    expect(document.querySelector('.fkc-textarea')).toBe(field.closest('.fkc-input'));
  });

  it('warns once in development, no matter how many times it renders', async () => {
    vi.resetModules();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { Textarea: Deprecated } = await import('../src/Textarea');
    const view = render(<Deprecated label="Notes" />);
    view.rerender(<Deprecated label="Notes" rows={5} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls.flat().join(' ')).toContain('deprecated');
    expect(warn.mock.calls.flat().join(' ')).toContain('<Input multiline />');
    warn.mockRestore();
  });
});
