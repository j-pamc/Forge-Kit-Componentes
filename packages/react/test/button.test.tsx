/**
 * Spec tests — Button (spec/components/Button.md; contract: src/Button/component.json)
 * TDD: these tests fail until the implementation exists.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Button } from '../src';

afterEach(cleanup);

const buttonCss = readFileSync(
  path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'button.css'),
  'utf8'
);

const cssRule = (selector: string) => {
  const start = buttonCss.indexOf(`\n  ${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return buttonCss.slice(start, buttonCss.indexOf('}', start));
};

describe('Button — render and attributes (spec sections 2 and 3)', () => {
  it('button element, type=button, class fkc-button, variant/size by default', () => {
    render(<Button>Save</Button>);
    const el = screen.getByRole('button', { name: 'Save' });
    expect(el.tagName).toBe('BUTTON');
    expect(el.getAttribute('type')).toBe('button');
    expect(el.className).toContain('fkc-button');
    expect(el.getAttribute('data-fkc-variant')).toBe('primary');
    expect(el.getAttribute('data-fkc-size')).toBe('md');
  });

  it('custom variant and size reflect in the attributes', () => {
    render(<Button variant="danger" size="lg">Delete</Button>);
    const el = screen.getByRole('button', { name: 'Delete' });
    expect(el.getAttribute('data-fkc-variant')).toBe('danger');
    expect(el.getAttribute('data-fkc-size')).toBe('lg');
  });

  it('disabled: attribute + data-fkc-disabled + click blocked', () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Go
      </Button>
    );
    const el = screen.getByRole('button', { name: 'Go' }) as HTMLButtonElement;
    expect(el.disabled).toBe(true);
    expect(el.getAttribute('data-fkc-disabled')).toBe('');
    fireEvent.click(el);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('focusableWhenDisabled: aria-disabled, no disabled, focus is kept and click ignored', () => {
    const onClick = vi.fn();
    render(
      <Button disabled focusableWhenDisabled onClick={onClick}>
        Go
      </Button>
    );
    const el = screen.getByRole('button', { name: 'Go' }) as HTMLButtonElement;
    expect(el.disabled).toBe(false);
    expect(el.getAttribute('aria-disabled')).toBe('true');
    el.focus();
    expect(document.activeElement).toBe(el);
    fireEvent.click(el);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Button — loading (spec section 4)', () => {
  it('aria-busy, NOT disabled (focus kept), spinner present, click blocked', () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>
    );
    const el = screen.getByRole('button', { name: /Save/ }) as HTMLButtonElement;
    expect(el.getAttribute('aria-busy')).toBe('true');
    expect(el.disabled).toBe(false);
    expect(el.querySelector('.fkc-button__spinner')).toBeTruthy();
    el.focus();
    expect(document.activeElement).toBe(el);
    fireEvent.click(el);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('texts: button.loading from the context (provider) or from the prop', () => {
    const { unmount } = render(
      <Button loading texts={{ loading: 'Saving…' }}>
        X
      </Button>
    );
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Saving…');
    expect(status.closest('.fkc-button')).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'button.loading': 'From provider…' }}>
        <Button loading>Y</Button>
      </ForgeKCProvider>
    );
    expect(screen.getByRole('status').textContent).toBe('From provider…');
  });
});

describe('Button — shortcut (T1204)', () => {
  it('renders the shortcut with a muted Kbd at the end', () => {
    render(<Button shortcut="Mod+K">Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' }) as HTMLElement;
    const shortcut = button.querySelector('.fkc-button__shortcut')!;
    expect(shortcut.querySelector('kbd.fkc-kbd')).toBeTruthy();
    expect(shortcut.textContent).toContain('K');
    expect(shortcut.getAttribute('aria-hidden')).toBe('true');
  });

  it('registers the shortcut with the provider engine and runs the button', () => {
    const onClick = vi.fn();
    render(
      <ForgeKCProvider>
        <Button shortcut="Mod+K" onClick={onClick}>
          Save
        </Button>
      </ForgeKCProvider>
    );
    fireEvent.keyDown(window, { key: 'K', ctrlKey: true });
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('Button — iconOnly and dev errors (file 04, section 6)', () => {
  it('iconOnly without aria-label → console.error with the teaching message', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <Button iconOnly>
        <svg data-testid="i" />
      </Button>
    );
    expect(spy.mock.calls.flat().join(' ')).toContain('[ForgeKC]');
    expect(spy.mock.calls.flat().join(' ')).toContain('aria-label');
  });

  it('iconOnly with aria-label → no error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <Button iconOnly aria-label="Close">
        <svg />
      </Button>
    );
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('Button — asChild (spec section 3; SPA navigation via Link, ADR-0004)', () => {
  it('renders the child with merged props (href and classes)', () => {
    render(
      <Button asChild>
        <a href="/new">New</a>
      </Button>
    );
    const a = screen.getByText('New');
    expect(a.tagName).toBe('A');
    expect(a.getAttribute('href')).toBe('/new');
    expect(a.className).toContain('fkc-button');
    expect(a.getAttribute('data-fkc-variant')).toBe('primary');
  });

  it('keeps the child onClick and still blocks it while disabled', () => {
    const childClick = vi.fn();
    const buttonClick = vi.fn();
    const { unmount } = render(
      <Button asChild onClick={buttonClick}>
        <a href="/x" onClick={childClick}>
          Go
        </a>
      </Button>
    );
    fireEvent.click(screen.getByText('Go'));
    expect(childClick).toHaveBeenCalledTimes(1);
    expect(buttonClick).toHaveBeenCalledTimes(1);
    unmount();

    render(
      <Button asChild disabled onClick={buttonClick}>
        <a href="/x" onClick={childClick}>
          Off
        </a>
      </Button>
    );
    fireEvent.click(screen.getByText('Off'));
    expect(childClick).toHaveBeenCalledTimes(1);
    expect(buttonClick).toHaveBeenCalledTimes(1);
  });

  it('announces loading with the status region when rendering a child', () => {
    render(
      <Button asChild loading texts={{ loading: 'Saving…' }}>
        <a href="/x">Save</a>
      </Button>
    );
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Saving…');
    expect(status.closest('.fkc-button')).toBeTruthy();
  });

  it('gives a non-interactive child the button role, a tab stop and Enter/Space activation', () => {
    const onClick = vi.fn();
    render(
      <Button asChild onClick={onClick}>
        <span>Go</span>
      </Button>
    );
    const el = screen.getByRole('button', { name: 'Go' });
    expect(el.tagName).toBe('SPAN');
    expect(el.getAttribute('tabindex')).toBe('0');
    fireEvent.keyDown(el, { key: 'Enter' });
    expect(onClick).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(el, { key: ' ' });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('removes the href and the tab stop from a disabled link child', () => {
    const onClick = vi.fn();
    render(
      <Button asChild disabled onClick={onClick}>
        <a href="/x">Off</a>
      </Button>
    );
    const el = screen.getByText('Off');
    expect(el.getAttribute('href')).toBeNull();
    expect(el.getAttribute('tabindex')).toBe('-1');
    expect(el.getAttribute('aria-disabled')).toBe('true');
    expect(el.getAttribute('data-fkc-disabled')).toBe('');
    fireEvent.click(el);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps a disabled link child focusable when focusableWhenDisabled is set', () => {
    render(
      <Button asChild disabled focusableWhenDisabled>
        <a href="/x">Off</a>
      </Button>
    );
    const el = screen.getByText('Off');
    expect(el.getAttribute('href')).toBe('/x');
    expect(el.getAttribute('aria-disabled')).toBe('true');
    el.focus();
    expect(document.activeElement).toBe(el);
  });
});

describe('Button — layout and high contrast rules (spec section 4)', () => {
  it('clips a long label with an ellipsis instead of letting it escape the container', () => {
    expect(cssRule('.fkc-button')).toContain('max-inline-size: 100%');
    const label = cssRule('.fkc-button__label');
    expect(label).toContain('min-inline-size: 0');
    expect(label).toContain('overflow: hidden');
    expect(label).toContain('text-overflow: ellipsis');
  });

  it('uses stroke tokens instead of literal border, underline and spinner sizes', () => {
    expect(cssRule('.fkc-button')).toContain('border: var(--fkc-stroke-1) solid');
    expect(cssRule('.fkc-button[data-fkc-variant="link"]')).toContain(
      'text-underline-offset: var(--fkc-stroke-2)'
    );
    expect(buttonCss).toContain('text-decoration-thickness: var(--fkc-stroke-2)');
    expect(cssRule('.fkc-button__spinner')).toContain(
      'border: var(--fkc-stroke-2) solid currentColor'
    );
  });

  it('keeps a visible edge and focus ring in forced-colors mode', () => {
    const media = buttonCss.slice(buttonCss.indexOf('@media (forced-colors: active)'));
    expect(media).toContain('.fkc-button {');
    expect(media).toContain('border-color: ButtonText');
    expect(media).toContain('outline: var(--fkc-stroke-2) solid Highlight');
  });

  it('stops the spinner when reduced motion is requested', () => {
    const media = buttonCss.slice(buttonCss.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(media).toContain('.fkc-button__spinner {');
    expect(media).toContain('animation: none');
  });
});

describe('Button — color and background props', () => {
  it('color and background feed the component tokens as inline custom properties', () => {
    render(
      <Button color="--brand-ink" background="#0b5fff">
        Save
      </Button>
    );
    const el = screen.getByRole('button', { name: 'Save' });
    expect(el.style.getPropertyValue('--fkc-button-fg')).toBe('var(--brand-ink)');
    expect(el.style.getPropertyValue('--fkc-button-bg')).toBe('#0b5fff');
  });

  it('without the props there is no inline custom property', () => {
    render(<Button>Save</Button>);
    const el = screen.getByRole('button', { name: 'Save' });
    expect(el.style.getPropertyValue('--fkc-button-fg')).toBe('');
    expect(el.style.getPropertyValue('--fkc-button-bg')).toBe('');
  });

  it('keeps a caller style', () => {
    render(<Button style={{ marginTop: 4 }}>Save</Button>);
    const el = screen.getByRole('button', { name: 'Save' });
    expect(el.style.marginTop).toBe('4px');
  });

  it('re-checks the contrast when color changes and logs a second, different warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const computed = vi.spyOn(window, 'getComputedStyle').mockImplementation((node) => {
      const el = node as HTMLElement;
      const fg = el.style.getPropertyValue('--fkc-button-fg') || 'rgb(255, 255, 255)';
      return {
        color: fg,
        backgroundColor: 'rgb(255, 255, 255)',
        getPropertyValue: () => ''
      } as unknown as CSSStyleDeclaration;
    });
    const { rerender } = render(<Button color="#ffffff">Save</Button>);
    expect(warn).toHaveBeenCalledTimes(1);
    const first = String(warn.mock.calls[0]![0]);

    rerender(<Button color="#999999">Save</Button>);
    expect(warn).toHaveBeenCalledTimes(2);
    const second = String(warn.mock.calls[1]![0]);
    expect(second).not.toBe(first);

    computed.mockRestore();
    warn.mockRestore();
  });
});

describe('ForgeKCProvider — theme (file 02, section 4)', () => {
  it('mode=dark writes data-mode on the html', () => {
    render(
      <ForgeKCProvider mode="dark">
        <span />
      </ForgeKCProvider>
    );
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
    expect(document.cookie).toContain('fkc-mode=dark');
  });

  it('mode=light writes data-mode=light', () => {
    render(
      <ForgeKCProvider mode="light">
        <span />
      </ForgeKCProvider>
    );
    expect(document.documentElement.getAttribute('data-mode')).toBe('light');
  });
});

describe('Button asChild — component children', () => {
  it('keeps the role of a component child (a router-style link stays a link)', () => {
    const RouterLink = ({ href, children }: { href: string; children?: React.ReactNode }) => <a href={href}>{children}</a>;
    render(
      <Button asChild variant="ghost">
        <RouterLink href="/">Go home</RouterLink>
      </Button>
    );
    expect(screen.getByRole('link', { name: 'Go home' })).toBeTruthy();
  });
});

describe('Button — customization contract', () => {
  it('applies a variant from the provider defaults, and a prop overrides it', () => {
    const config = {
      components: { defaults: { Button: { variant: 'danger', size: 'lg' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Button>Delete</Button>
      </ForgeKCProvider>
    );
    let el = screen.getByRole('button', { name: 'Delete' });
    expect(el.getAttribute('data-fkc-variant')).toBe('danger');
    expect(el.getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Button variant="ghost" size="sm">
          Cancel
        </Button>
      </ForgeKCProvider>
    );
    el = screen.getByRole('button', { name: 'Cancel' });
    expect(el.getAttribute('data-fkc-variant')).toBe('ghost');
    expect(el.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.label on the label span', () => {
    render(<Button classNames={{ label: 'label-class' }}>Save</Button>);
    const label = screen.getByText('Save');
    expect(label.className).toBe('fkc-button__label label-class');
  });

  it('unstyled removes fkc-button but keeps data-fkc-variant and consumer classes', () => {
    render(
      <Button unstyled className="app-button">
        Save
      </Button>
    );
    const el = screen.getByRole('button', { name: 'Save' });
    expect(el.className).toBe('app-button');
    expect(el.className).not.toContain('fkc-button');
    expect(el.getAttribute('data-fkc-variant')).toBe('primary');
  });

  it('inherits --fkc-button-bg set on an ancestor wrapper (T401)', () => {
    render(
      <div data-testid="area" style={{ '--fkc-button-bg': 'rgb(1, 2, 3)' } as React.CSSProperties}>
        <Button>Save</Button>
      </div>
    );
    const area = screen.getByTestId('area');
    const button = screen.getByRole('button', { name: 'Save' });
    expect(area.contains(button)).toBe(true);
    expect(area.style.getPropertyValue('--fkc-button-bg')).toBe('rgb(1, 2, 3)');

    const computed = window.getComputedStyle(button);
    // The child inherits the ancestor's value: no local declaration shadows it.
    expect(computed.getPropertyValue('--fkc-button-bg').trim()).toBe('rgb(1, 2, 3)');
    const background = computed.backgroundColor || computed.background;
    if (/rgb\(1,\s*2,\s*3\)/.test(background)) {
      // A browser resolves the inherited custom property through the var() read.
      expect(background).toMatch(/rgb\(1,\s*2,\s*3\)/);
    } else {
      // jsdom inherits custom properties but does not evaluate var() in
      // background-color: assert the inheriting CSS text instead.
      expect(buttonCss).toContain('background: var(--fkc-button-bg, var(--_bg));');
      expect(cssRule('.fkc-button')).not.toMatch(/--fkc-button-bg\s*:/);
      expect(cssRule('.fkc-button[data-fkc-variant="secondary"]')).not.toMatch(
        /--fkc-button-bg\s*:/
      );
    }
  });
});
