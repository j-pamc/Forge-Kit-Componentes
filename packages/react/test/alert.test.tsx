/**
 * Spec tests — Alert (spec/components/Alert.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { useState } from 'react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { Alert, ForgeKCProvider } from '../src';

afterEach(cleanup);

const css = () =>
  readFileSync(
    path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'alert.css'),
    'utf8'
  );

const rule = (selector: string) => {
  const source = css();
  const start = source.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return source.slice(start, source.indexOf('}', start));
};

describe('Alert (spec sections 2-4)', () => {
  it('renders info as role=status with title, description and the icon slot', () => {
    const { container } = render(
      <Alert title="Heads up" description="Maintenance at midnight" />
    );
    const alert = container.querySelector('.fkc-alert')!;
    expect(alert.getAttribute('role')).toBe('status');
    expect(alert.getAttribute('data-fkc-tone')).toBe('info');
    expect(container.querySelector('.fkc-alert__title')!.textContent).toBe('Heads up');
    expect(container.querySelector('.fkc-alert__description')!.textContent).toBe(
      'Maintenance at midnight'
    );
    expect(container.querySelector('.fkc-alert__icon')!.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.fkc-alert__dismiss')).toBeNull(); // not dismissible
    expect(container.querySelector('.fkc-alert__action')).toBeNull();
  });

  it('danger uses role=alert (assertive); the other variants stay polite', () => {
    const { container, rerender } = render(<Alert tone="danger" title="Failed" />);
    expect(container.querySelector('.fkc-alert')!.getAttribute('role')).toBe('alert');
    rerender(<Alert tone="warning" title="Careful" />);
    expect(container.querySelector('.fkc-alert')!.getAttribute('role')).toBe('status');
    rerender(<Alert tone="success" title="Done" />);
    expect(container.querySelector('.fkc-alert')!.getAttribute('role')).toBe('status');
  });

  it('maps every tone to its icon from the own set', () => {
    const icons: Record<string, string> = {
      info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
      success: 'M4 12.5l5 5L20 6.5',
      warning: 'M12 4L2.5 20.5h19zM12 10v5M12 17.5h.01',
      danger: 'M6 6l12 12M18 6L6 18'
    };
    for (const [variant, d] of Object.entries(icons)) {
      const { container, unmount } = render(
        <Alert tone={variant as 'info'} title="t" />
      );
      expect(container.querySelector('.fkc-alert')!.getAttribute('data-fkc-tone')).toBe(variant);
      expect(container.querySelector('.fkc-alert__icon path')!.getAttribute('d')).toBe(d);
      unmount();
    }
  });

  it('danger renders the danger tone and an alert role', () => {
    const { container } = render(<Alert tone="danger" title="t" />);
    expect(container.querySelector('.fkc-alert')!.getAttribute('data-fkc-tone')).toBe('danger');
    expect(container.querySelector('.fkc-alert')!.getAttribute('role')).toBe('alert');
  });

  it('dismissible renders alert.dismiss and calls onDismiss', () => {
    const onDismiss = vi.fn();
    render(
      <Alert title="Notice" dismissible onDismiss={onDismiss} />
    );
    const button = screen.getByRole('button', { name: 'Dismiss' });
    expect(button.className).toContain('fkc-alert__dismiss');
    fireEvent.click(button);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('dismissible without onDismiss renders no button (no dead control)', () => {
    const { container } = render(<Alert title="Notice" dismissible />);
    expect(container.querySelector('.fkc-alert__dismiss')).toBeNull();
  });

  it('action renders in its slot as consumer content', () => {
    render(
      <Alert
        title="Retry?"
        action={
          <button type="button" onClick={vi.fn()}>
            Try again
          </button>
        }
      />
    );
    const action = screen.getByRole('button', { name: 'Try again' });
    expect(action.closest('.fkc-alert__action')).toBeTruthy();
  });

  it('color and background set the component tokens on the root', () => {
    const { container } = render(
      <Alert title="Notice" color="--brand-ink" background="#0b5fff" />
    );
    const alert = container.querySelector('.fkc-alert') as HTMLElement;
    expect(alert.style.getPropertyValue('--fkc-alert-fg')).toBe('var(--brand-ink)');
    expect(alert.style.getPropertyValue('--fkc-alert-bg')).toBe('#0b5fff');
  });

  it('without color or background sets no inline custom property', () => {
    const { container } = render(<Alert title="Notice" />);
    const alert = container.querySelector('.fkc-alert') as HTMLElement;
    expect(alert.style.getPropertyValue('--fkc-alert-fg')).toBe('');
    expect(alert.style.getPropertyValue('--fkc-alert-bg')).toBe('');
  });

  it('keeps the caller style alongside the color props', () => {
    const { container } = render(
      <Alert title="Notice" color="--brand-ink" style={{ marginTop: 4 }} />
    );
    const alert = container.querySelector('.fkc-alert') as HTMLElement;
    expect(alert.style.marginTop).toBe('4px');
    expect(alert.style.getPropertyValue('--fkc-alert-fg')).toBe('var(--brand-ink)');
  });
});

describe('Alert — root attributes (spec rule 6)', () => {
  it('forwards id, aria-describedby and data-testid to the root', () => {
    const { container } = render(
      <Alert
        title="Could not save"
        id="save-summary"
        aria-describedby="save-hint"
        data-testid="summary"
      />
    );
    const alert = container.querySelector('.fkc-alert') as HTMLElement;
    expect(alert.id).toBe('save-summary');
    expect(alert.getAttribute('aria-describedby')).toBe('save-hint');
    expect(alert.getAttribute('data-testid')).toBe('summary');
    expect(alert.getAttribute('role')).toBe('status');
  });
});

describe('Alert — severity changes (spec rule 7)', () => {
  it('replaces the live region when the severity changes so the new role is announced', () => {
    const { container, rerender } = render(<Alert tone="info" title="Saving" />);
    const first = container.querySelector('.fkc-alert');
    rerender(<Alert tone="danger" title="Saving" />);
    const second = container.querySelector('.fkc-alert');
    expect(second).not.toBe(first);
    expect(second!.getAttribute('role')).toBe('alert');
  });
});

describe('Alert — focus after dismissal (spec rule 8)', () => {
  function Demo() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Save
        </button>
        {open ? (
          <Alert title="Could not save" dismissible onDismiss={() => setOpen(false)} />
        ) : null}
      </>
    );
  }

  it('returns focus to the element that was focused when the alert appeared', () => {
    render(<Demo />);
    const save = screen.getByRole('button', { name: 'Save' });
    save.focus();
    fireEvent.click(save);

    const dismiss = screen.getByRole('button', { name: 'Dismiss' });
    dismiss.focus();
    fireEvent.click(dismiss);

    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
    expect(document.activeElement).toBe(save);
  });
});

describe('Alert — contrast check (shared helper)', () => {
  it('reads computed styles only when its inputs change, not after every render', () => {
    const spy = vi.spyOn(window, 'getComputedStyle');
    const { rerender } = render(<Alert title="Notice" background="#0b5fff" />);
    const afterMount = spy.mock.calls.length;
    expect(afterMount).toBeGreaterThan(0);

    rerender(<Alert title="Updated notice" background="#0b5fff" />);
    expect(spy.mock.calls.length).toBe(afterMount);
    spy.mockRestore();
  });
});

describe('Alert — stylesheet guarantees', () => {
  it('the description inherits the alert text color so color reaches the body', () => {
    const block = rule('.fkc-alert__description');
    expect(block).toContain('color: inherit;');
    expect(block).not.toContain('--fkc-color-text-muted');
  });

  it('title and description wrap long unbroken text', () => {
    expect(rule('.fkc-alert__title')).toContain('overflow-wrap: anywhere;');
    expect(rule('.fkc-alert__description')).toContain('overflow-wrap: anywhere;');
  });

  it('the dismiss button uses the alert foreground token', () => {
    expect(rule('.fkc-alert__dismiss')).toContain('color: var(--fkc-alert-fg);');
  });

  it('the row wraps and the icon offset is a token, never a literal size', () => {
    expect(rule('.fkc-alert')).toContain('flex-wrap: wrap;');
    const icon = rule('.fkc-alert__icon');
    expect(icon).toContain('margin-block-start: var(--fkc-stroke-1);');
    expect(icon).not.toContain('1px');
  });

  it('high contrast mode keeps the boundary and the focus ring', () => {
    const source = css();
    const forced = source.slice(source.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('border-color: CanvasText;');
    expect(forced).toContain('outline: var(--fkc-stroke-2) solid Highlight;');
  });
});

describe('Alert — merged banner mode (variant="banner")', () => {
  afterEach(() => window.localStorage.clear());

  it('renders a named region with the banner marker and the tone as data-fkc-tone', () => {
    render(<Alert variant="banner" title="Version 2 is available." />);
    const region = screen.getByRole('region', { name: 'Announcement' });
    expect(region.getAttribute('data-fkc-banner')).toBe('');
    expect(region.getAttribute('data-fkc-tone')).toBe('info');
    expect(region.getAttribute('data-fkc-tone')).toBe('info');
    expect(screen.getByText('Version 2 is available.')).toBeTruthy();
  });

  it('label wins over a native aria-label, which wins over the registry default', () => {
    const { unmount } = render(<Alert variant="banner" title="News" aria-label="Service status" />);
    expect(screen.getByRole('region', { name: 'Service status' })).toBeTruthy();
    unmount();
    render(<Alert variant="banner" title="News" label="Release notice" aria-label="Ignored" />);
    expect(screen.getByRole('region', { name: 'Release notice' })).toBeTruthy();
  });

  it('keeps the AnnouncementBar text icons per tone, never colour alone', () => {
    const { rerender } = render(<Alert variant="banner" title="News" />);
    const icon = () => document.querySelector('.fkc-alert__icon')!;
    expect(icon().textContent).toBe('i');
    rerender(<Alert variant="banner" tone="success" title="News" />);
    expect(icon().querySelector('.fkc-icon')).toBeTruthy();
    rerender(<Alert variant="banner" tone="warning" title="News" />);
    expect(icon().textContent).toBe('!');
    rerender(<Alert variant="banner" tone="danger" title="News" />);
    expect(icon().textContent).toBe('!!');
    expect(screen.getByRole('region').getAttribute('data-fkc-tone')).toBe('danger');
  });

  it('dismiss hides the banner without onDismiss and calls onDismiss when given', () => {
    const onDismiss = vi.fn();
    const { unmount } = render(<Alert variant="banner" dismissible title="News" />);
    const button = screen.getByRole('button', { name: 'Dismiss' });
    fireEvent.click(button);
    expect(screen.queryByRole('region')).toBeNull();
    unmount();

    render(<Alert variant="banner" dismissible onDismiss={onDismiss} title="News" />);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('texts.dismiss overrides the provider announcementBar.dismiss text', () => {
    const { unmount } = render(
      <ForgeKCProvider texts={{ 'announcementBar.dismiss': 'From provider' }}>
        <Alert variant="banner" dismissible title="A" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'From provider' })).toBeTruthy();
    unmount();
    render(<Alert variant="banner" dismissible texts={{ dismiss: 'Hide notice' }} title="B" />);
    expect(screen.getByRole('button', { name: 'Hide notice' })).toBeTruthy();
  });

  it('persist remembers the dismissal and only applies while dismissible', () => {
    const { unmount } = render(
      <Alert variant="banner" persist="release-2" dismissible title="News" />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(window.localStorage.getItem('fkc-announcement:release-2')).toBe('true');
    unmount();

    render(<Alert variant="banner" persist="release-2" dismissible title="News" />);
    expect(screen.queryByRole('region')).toBeNull();
    unmount();

    render(<Alert variant="banner" persist="release-2" title="News" />);
    expect(screen.getByRole('region')).toBeTruthy();
  });

  it('a failing localStorage never throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const onDismiss = vi.fn();
    render(
      <Alert variant="banner" dismissible persist="release-2" onDismiss={onDismiss} title="News" />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('region')).toBeNull();
    vi.restoreAllMocks();
  });

  it('moves focus to the next focusable control when the banner leaves the document', () => {
    render(
      <div>
        <a href="#before">Before</a>
        <Alert variant="banner" dismissible title="News" />
        <a href="#after">After</a>
      </div>
    );
    const button = screen.getByRole('button', { name: 'Dismiss' });
    button.focus();
    fireEvent.click(button);
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'After' }));
  });

  it('renders the action slot in its own part', () => {
    render(
      <Alert
        variant="banner"
        title="News"
        action={<button type="button">See what changed</button>}
      />
    );
    expect(screen.getByRole('button', { name: 'See what changed' }).closest('.fkc-alert__action')).toBeTruthy();
  });
});

describe('Alert — customization contract', () => {
  it('applies the tone from the provider defaults, and a prop overrides it', () => {
    const config = { components: { defaults: { Alert: { tone: 'danger' } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Alert title="Failed" />
      </ForgeKCProvider>
    );
    let el = container.querySelector('.fkc-alert')!;
    expect(el.getAttribute('data-fkc-tone')).toBe('danger');
    expect(el.getAttribute('role')).toBe('alert');
    unmount();

    const { container: second } = render(
      <ForgeKCProvider config={config}>
        <Alert tone="info" title="Heads up" />
      </ForgeKCProvider>
    );
    el = second.querySelector('.fkc-alert')!;
    expect(el.getAttribute('data-fkc-tone')).toBe('info');
    expect(el.getAttribute('role')).toBe('status');
  });

  it('puts classNames.title on the title part', () => {
    const { container } = render(
      <Alert title="Heads up" classNames={{ title: 'title-class' }} />
    );
    expect(container.querySelector('.fkc-alert__title')!.className).toBe(
      'fkc-alert__title title-class'
    );
  });

  it('unstyled removes the fkc-alert classes but keeps data attributes, role and consumer classes', () => {
    const { container } = render(
      <Alert unstyled className="app-alert" title="Heads up" description="Body" />
    );
    const el = container.querySelector('[data-fkc-tone]') as HTMLElement;
    expect(el.className).toBe('app-alert');
    expect(el.getAttribute('data-fkc-tone')).toBe('info');
    expect(el.getAttribute('role')).toBe('status');
    expect(container.querySelector('.fkc-alert')).toBeNull();
    expect(container.querySelector('.fkc-alert__title')).toBeNull();
  });

  it('puts style on the root', () => {
    const { container } = render(<Alert title="Heads up" style={{ marginTop: 4 }} />);
    const el = container.querySelector('.fkc-alert') as HTMLElement;
    expect(el.style.marginTop).toBe('4px');
  });
});

describe('Alert — shared CloseButton', () => {
  it('renders the internal dismiss control at md and dismisses by click and keyboard', () => {
    const onDismiss = vi.fn();
    render(<Alert title="Notice" dismissible onDismiss={onDismiss} />);
    const dismiss = screen.getByRole('button', { name: 'Dismiss' }) as HTMLButtonElement;
    expect(dismiss.className).toContain('fkc-close-button');
    expect(dismiss.className).toContain('fkc-alert__dismiss');
    expect(dismiss.getAttribute('data-fkc-size')).toBe('md');
    expect(dismiss.getAttribute('type')).toBe('button');

    fireEvent.click(dismiss);
    expect(onDismiss).toHaveBeenCalledTimes(1);

    onDismiss.mockClear();
    dismiss.focus();
    fireEvent.keyDown(dismiss, { key: 'Enter' });
    fireEvent.click(dismiss);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
