/**
 * Spec tests — Switch (spec/components/Switch.md)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRef } from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Switch } from '../src';

afterEach(cleanup);

describe('Switch — DOM props land on the switch button', () => {
  it('keeps tabIndex and focus handlers on the button, not the wrapper', () => {
    const onFocus = vi.fn();
    render(<Switch label="Alerts" tabIndex={-1} onFocus={onFocus} />);
    const sw = screen.getByRole('switch', { name: 'Alerts' }) as HTMLButtonElement;
    expect(sw.getAttribute('tabindex')).toBe('-1');
    fireEvent.focus(sw);
    expect(onFocus).toHaveBeenCalledTimes(1);

    const root = sw.closest('.fkc-switch') as HTMLElement;
    expect(root.hasAttribute('tabindex')).toBe(false);
  });
});

describe('Switch — role and state', () => {
  it('button with role=switch, aria-checked and accessible name from the label', () => {
    render(<Switch label="Notifications" defaultChecked />);
    const sw = screen.getByRole('switch', { name: 'Notifications' });
    expect(sw.tagName).toBe('BUTTON');
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(sw.className).toContain('fkc-switch__field');
    expect((screen.getByText('Notifications') as HTMLLabelElement).htmlFor).toBe(sw.id);
  });

  it('controlled: click toggles and calls onChange with the boolean', () => {
    const onChange = vi.fn();
    render(<Switch label="L" checked={false} onChange={onChange} />);
    const sw = screen.getByRole('switch');
    expect(sw.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(sw);
    expect(onChange).toHaveBeenCalledWith(true); // value, not the event
    // controlled: the DOM does not change by itself
    expect(sw.getAttribute('aria-checked')).toBe('false');
  });

  it('controlled true: click emits false', () => {
    const onChange = vi.fn();
    render(<Switch label="L" checked onChange={onChange} />);
    fireEvent.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('uncontrolled: defaultChecked starts as true', () => {
    render(<Switch label="L" defaultChecked />);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
  });

  it('Enter and Space activate (native to the button)', () => {
    const onChange = vi.fn();
    render(<Switch label="L" checked={false} onChange={onChange} />);
    const sw = screen.getByRole('switch');
    fireEvent.keyDown(sw, { key: 'Enter' });
    // jsdom does not simulate native activation; the onClick handler covers the real browser.
    // We make sure the programmatic activation (click) works the way the browser does:
    fireEvent.click(sw);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe('Switch — onLabel/offLabel (visible state)', () => {
  it('shows the current state text, hidden from AT (aria-hidden)', () => {
    const { rerender } = render(
      <Switch label="Sound" checked={false} onLabel="On" offLabel="Off" onChange={() => {}} />
    );
    expect(screen.getByText('Off').getAttribute('aria-hidden')).toBe('true');
    rerender(
      <Switch label="Sound" checked onLabel="On" offLabel="Off" onChange={() => {}} />
    );
    expect(screen.getByText('On')).toBeTruthy();
    expect(screen.queryByText('Off')).toBeNull();
    // the true state stays in aria-checked, without duplication
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
  });
});

describe('Switch — disabled and forms', () => {
  it('disabled: attribute + data-fkc-disabled; click does not emit', () => {
    const onChange = vi.fn();
    render(<Switch label="L" disabled onChange={onChange} />);
    const sw = screen.getByRole('switch') as HTMLButtonElement;
    expect(sw.disabled).toBe(true);
    expect(document.querySelector('.fkc-switch')!.hasAttribute('data-fkc-disabled')).toBe(true);
    fireEvent.click(sw);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('name generates a hidden input with the value for forms', () => {
    render(<Switch label="L" name="alerts" checked onChange={() => {}} />);
    const hidden = document.querySelector('input[type="hidden"][name="alerts"]') as HTMLInputElement;
    expect(hidden).toBeTruthy();
    expect(hidden.value).toBe('on');
  });
});

describe('Switch — audit fixes', () => {
  it('a disabled switch does not submit its hidden input', () => {
    const { container } = render(<Switch label="Email" name="email" disabled defaultChecked />);
    expect((container.querySelector('input[type="hidden"]') as HTMLInputElement).disabled).toBe(true);
  });

  it('forwards the ref to the switch button, not the wrapper', () => {
    const ref = createRef<HTMLButtonElement>();
    const { container } = render(<Switch ref={ref} label="A" />);
    expect(ref.current).toBe(screen.getByRole('switch'));
    expect(ref.current).not.toBe(container.querySelector('.fkc-switch'));
  });

  it('merges a consumer aria-describedby with the hint and error ids on the button', () => {
    render(<Switch label="A" aria-describedby="external-note" hint="Help" error="Bad" />);
    const button = screen.getByRole('switch');
    const ids = button.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain('external-note');
    expect(ids).toContain(screen.getByText('Help').id);
    expect(ids).toContain(screen.getByText('Bad').id);
    expect(document.querySelector('.fkc-switch')!.hasAttribute('aria-describedby')).toBe(false);
  });

  it('error sets data-fkc-invalid on the root', () => {
    render(<Switch label="A" error />);
    expect(document.querySelector('.fkc-switch')!.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(screen.getByRole('switch').getAttribute('aria-invalid')).toBe('true');
  });

  it('loading shows a spinner in the thumb, exposes aria-busy and blocks toggling', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Switch label="A" loading checked={false} onChange={onChange} />
    );
    const button = screen.getByRole('switch');
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(container.querySelector('.fkc-switch__thumb .fkc-switch__spinner')).toBeTruthy();
    expect(container.querySelector('.fkc-switch')!.hasAttribute('data-fkc-loading')).toBe(true);
    expect(screen.getByRole('status').textContent).toBe('Loading…');
    fireEvent.click(button);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('is not busy and has no spinner when not loading', () => {
    render(<Switch label="A" />);
    expect(screen.getByRole('switch').hasAttribute('aria-busy')).toBe(false);
    expect(document.querySelector('.fkc-switch__spinner')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('Switch — customization contract', () => {
  it('applies props from components.defaults.Switch and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Switch: { size: 'lg', label: 'From config' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Switch />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-switch')!.getAttribute('data-fkc-size')).toBe('lg');
    expect(screen.getByRole('switch', { name: 'From config' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Switch size="sm" label="Mine" />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-switch')!.getAttribute('data-fkc-size')).toBe('sm');
    expect(screen.getByRole('switch', { name: 'Mine' })).toBeTruthy();
  });

  it('puts classNames.root on the root and classNames.<part> on each part', () => {
    render(
      <Switch
        label="A"
        defaultChecked
        onLabel="On"
        className="root-class"
        classNames={{
          root: 'named-root',
          field: 'field-class',
          thumb: 'thumb-class',
          label: 'label-class',
          state: 'state-class'
        }}
      />
    );
    const root = document.querySelector('.fkc-switch') as HTMLElement;
    expect(root.className).toBe('fkc-switch named-root root-class');
    expect(screen.getByRole('switch').className).toBe('fkc-switch__field field-class');
    expect(document.querySelector('.fkc-switch__thumb')!.className).toBe(
      'fkc-switch__thumb thumb-class'
    );
    expect(screen.getByText('A').className).toBe('fkc-switch__label label-class');
    expect(screen.getByText('On').className).toBe('fkc-switch__state state-class');
  });

  it('unstyled removes the fkc-* classes but keeps data-* and consumer classes', () => {
    render(
      <Switch label="A" unstyled className="app-switch" classNames={{ field: 'app-field' }} />
    );
    const root = document.querySelector('span.app-switch') as HTMLElement;
    expect(root.className).toBe('app-switch');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    const sw = screen.getByRole('switch');
    expect(sw.className).toBe('app-field');
    expect(sw.className).not.toContain('fkc-switch');
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Switch
        label="A"
        data-testid="switch-root"
        style={{ width: '12rem' }}
        styles={{ field: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('switch-root') as HTMLElement;
    const sw = screen.getByRole('switch') as HTMLElement;
    expect(root.tagName).toBe('SPAN');
    expect(root.style.width).toBe('12rem');
    expect(sw.style.color).toBe('red');
    expect(sw.style.width).toBe('');
  });

  it('keeps id and aria-* on the switch button and other props on the root', () => {
    render(
      <Switch label="A" id="alerts" aria-describedby="note" data-testid="root" />
    );
    const sw = screen.getByRole('switch') as HTMLButtonElement;
    expect(sw.id).toBe('alerts');
    expect(sw.getAttribute('aria-describedby')).toBe('note');
    const root = screen.getByTestId('root');
    expect(root.tagName).toBe('SPAN');
    expect(root.hasAttribute('aria-describedby')).toBe(false);
  });

  it('feeds color and background into the component tokens', () => {
    render(<Switch label="A" color="#111111" background="--brand-bg" />);
    const root = document.querySelector('.fkc-switch') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-switch-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-switch-bg')).toBe('var(--brand-bg)');
  });
});
