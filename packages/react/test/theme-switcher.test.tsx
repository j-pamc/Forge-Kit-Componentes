/**
 * Spec tests — ThemeSwitcher (spec/components/ThemeSwitcher.md; contract: src/ThemeSwitcher/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { icons } from '@forgekc/core';
import { ForgeKCProvider, ThemeSwitcher } from '../src';

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(document, 'cookie');
  document.documentElement.removeAttribute('data-mode');
  document.documentElement.dir = '';
  document.cookie = 'fkc-mode=; max-age=0; path=/';
  if (originalMatchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia
    });
  } else {
    Reflect.deleteProperty(window, 'matchMedia');
  }
});

const stubMatchMedia = (matches: boolean) => {
  const listeners: Array<() => void> = [];
  const media = {
    matches,
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn((_type: string, listener: () => void) => listeners.push(listener)),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  };
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: () => media
  });
  return { media, listeners };
};

const indicatorOf = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.fkc-theme-switcher__indicator');

const iconPaths = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.fkc-theme-switcher__option .fkc-icon path')).map((node) =>
    node.getAttribute('d')
  );

describe('ThemeSwitcher — segmented (spec behaviour 1)', () => {
  it('renders a named radiogroup of icon options with a sliding indicator', () => {
    const { container } = render(<ThemeSwitcher />);
    const group = screen.getByRole('radiogroup', { name: 'Color mode' });
    expect(group.className).toContain('fkc-theme-switcher');
    expect(group.getAttribute('data-fkc-variant')).toBe('segmented');
    expect(group.getAttribute('data-fkc-size')).toBe('md');

    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('aria-label'))).toEqual([
      'Light',
      'Dark',
      'System'
    ]);
    expect(screen.getByRole('radio', { name: 'System' }).getAttribute('aria-checked')).toBe('true');

    // No raw buttons: each option is a library Button wrapped in an icon-only radiogroup.
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio.classList.contains('fkc-button')).toBe(true);
      expect(radio.querySelector('.fkc-icon')).toBeTruthy();
      expect(radio.textContent).toBe('');
    }

    const indicator = indicatorOf(container);
    expect(indicator).toBeTruthy();
    expect(indicator!.getAttribute('aria-hidden')).toBe('true');
    expect(indicator!.getAttribute('data-fkc-index')).toBe('2');
  });

  it('draws the three modes with the sun, moon and monitor icons', () => {
    const { container } = render(<ThemeSwitcher />);
    expect(iconPaths(container)).toEqual([icons.sun.d, icons.moon.d, icons.monitor.d]);
  });

  it('showLabels puts the registry text next to each icon', () => {
    render(<ThemeSwitcher showLabels />);
    for (const label of ['Light', 'Dark', 'System']) {
      const radio = screen.getByRole('radio', { name: label });
      expect(radio.querySelector('.fkc-button__label')?.textContent).toBe(label);
    }
  });

  it('modes prop limits the options in the given order', () => {
    const { container } = render(<ThemeSwitcher modes={['dark', 'light']} defaultValue="dark" />);
    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('aria-label'))).toEqual([
      'Dark',
      'Light'
    ]);
    expect(screen.queryByRole('radio', { name: 'System' })).toBeNull();
    expect(indicatorOf(container)!.getAttribute('data-fkc-index')).toBe('0');
  });

  it('arrows move the selection like native radios and call onChange', () => {
    const onChange = vi.fn();
    render(<ThemeSwitcher onChange={onChange} />);
    const system = screen.getByRole('radio', { name: 'System' });

    system.focus();
    fireEvent.keyDown(system, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('light');
    expect(screen.getByRole('radio', { name: 'Light' }).getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Light' }));

    fireEvent.keyDown(screen.getByRole('radio', { name: 'Light' }), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('system');
    expect(screen.getByRole('radio', { name: 'System' }).getAttribute('aria-checked')).toBe('true');
  });

  it('Home and End jump to the first and last options', () => {
    const onChange = vi.fn();
    render(<ThemeSwitcher onChange={onChange} />);
    const system = screen.getByRole('radio', { name: 'System' });

    fireEvent.keyDown(system, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith('light');
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Light' }));

    fireEvent.keyDown(screen.getByRole('radio', { name: 'Light' }), { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith('system');
    expect(document.activeElement).toBe(system);
  });

  it('arrow direction follows the reading direction', () => {
    document.documentElement.dir = 'rtl';
    const onChange = vi.fn();
    render(<ThemeSwitcher onChange={onChange} />);
    const system = screen.getByRole('radio', { name: 'System' });

    fireEvent.keyDown(system, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('light');
  });

  it('the indicator data attribute follows the active value', () => {
    const { container } = render(<ThemeSwitcher />);
    expect(indicatorOf(container)!.getAttribute('data-fkc-index')).toBe('2');

    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(indicatorOf(container)!.getAttribute('data-fkc-index')).toBe('1');
    expect(container.querySelector('.fkc-theme-switcher')!.getAttribute('data-fkc-active-index')).toBe(
      '1'
    );

    fireEvent.click(screen.getByRole('radio', { name: 'Light' }));
    expect(indicatorOf(container)!.getAttribute('data-fkc-index')).toBe('0');
  });
});

describe('ThemeSwitcher — toggle (spec behaviour 1)', () => {
  it('flips light/dark with a single icon button and swaps the icon', () => {
    const onChange = vi.fn();
    const { container } = render(<ThemeSwitcher variant="toggle" onChange={onChange} />);
    const toggle = screen.getByRole('button', { name: 'Switch to Dark' });
    expect(toggle.className).toContain('fkc-theme-switcher__toggle');
    expect(toggle.querySelectorAll('.fkc-theme-switcher__icon').length).toBe(2);
    expect(container.querySelector('.fkc-theme-switcher__swap')!.getAttribute('data-fkc-mode')).toBe(
      'light'
    );

    fireEvent.click(toggle);
    expect(onChange).toHaveBeenLastCalledWith('dark');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByRole('button', { name: 'Switch to Light' })).toBeTruthy();
    expect(container.querySelector('.fkc-theme-switcher__swap')!.getAttribute('data-fkc-mode')).toBe(
      'dark'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Switch to Light' }));
    expect(onChange).toHaveBeenLastCalledWith('light');
  });

  it('a long press opens the small System menu', () => {
    vi.useFakeTimers();
    try {
      render(<ThemeSwitcher variant="toggle" defaultValue="dark" />);
      const toggle = screen.getByRole('button', { name: 'Switch to Light' });

      fireEvent.pointerDown(toggle, { button: 0 });
      vi.advanceTimersByTime(499);
      expect(screen.queryByRole('menuitemradio', { name: 'System' })).toBeNull();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.getByRole('menuitemradio', { name: 'System' })).toBeTruthy();
      fireEvent.pointerUp(toggle);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a right-click opens a small menu with System', () => {
    const onChange = vi.fn();
    render(<ThemeSwitcher variant="toggle" defaultValue="dark" onChange={onChange} />);
    const toggle = screen.getByRole('button', { name: 'Switch to Light' });

    fireEvent.contextMenu(toggle);
    const system = screen.getByRole('menuitemradio', { name: 'System' });
    expect(system.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(system);
    expect(onChange).toHaveBeenLastCalledWith('system');
  });
});

describe('ThemeSwitcher — menu (spec behaviour 1)', () => {
  it('opens a dropdown menu with the three modes as radio items', () => {
    const onChange = vi.fn();
    render(<ThemeSwitcher variant="menu" defaultValue="dark" onChange={onChange} />);
    const trigger = screen.getByRole('button', { name: 'Color mode' });
    expect(trigger.className).toContain('fkc-theme-switcher__trigger');
    expect(trigger.querySelector('.fkc-icon path')?.getAttribute('d')).toBe(icons.moon.d);

    fireEvent.click(trigger);
    const radios = screen.getAllByRole('menuitemradio');
    expect(radios.map((radio) => radio.textContent)).toEqual(['Light', 'Dark', 'System']);
    expect(screen.getByRole('menuitemradio', { name: 'Dark' }).getAttribute('aria-checked')).toBe(
      'true'
    );

    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Light' }));
    expect(onChange).toHaveBeenLastCalledWith('light');
  });

  it('shows contrast and density as extra segmented groups when the props are given', () => {
    const onContrastChange = vi.fn();
    const onDensityChange = vi.fn();
    const { container } = render(
      <ThemeSwitcher
        variant="menu"
        contrast="high"
        density="compact"
        onContrastChange={onContrastChange}
        onDensityChange={onDensityChange}
      />
    );

    const contrast = screen.getByRole('radiogroup', { name: 'Contrast' });
    const density = screen.getByRole('radiogroup', { name: 'Density' });
    expect(contrast.querySelectorAll('[role="radio"]').length).toBe(2);
    expect(screen.getByRole('radio', { name: 'High' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Compact' }).getAttribute('aria-checked')).toBe('true');

    fireEvent.click(screen.getByRole('radio', { name: 'Normal' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Comfortable' }));
    expect(onContrastChange).toHaveBeenLastCalledWith('normal');
    expect(onDensityChange).toHaveBeenLastCalledWith('comfortable');
    expect(container.querySelector('.fkc-theme-switcher')!.getAttribute('data-fkc-contrast')).toBe(
      'normal'
    );
    expect(container.querySelector('.fkc-theme-switcher')!.getAttribute('data-fkc-density')).toBe(
      'comfortable'
    );
  });

  it('does not render extra groups when the props are absent', () => {
    render(<ThemeSwitcher variant="menu" />);
    expect(screen.queryByRole('radiogroup', { name: 'Contrast' })).toBeNull();
    expect(screen.queryByRole('radiogroup', { name: 'Density' })).toBeNull();
  });
});

describe('ThemeSwitcher — persistence (spec behaviour 2)', () => {
  it('choosing dark writes data-mode and the fkc-mode cookie', () => {
    const cookieWrites: string[] = [];
    const descriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
    Object.defineProperty(document, 'cookie', {
      configurable: true,
      get: () => descriptor?.get?.call(document) ?? '',
      set: (value: string) => {
        cookieWrites.push(value);
        descriptor?.set?.call(document, value);
      }
    });

    const onChange = vi.fn();
    render(<ThemeSwitcher onChange={onChange} />);

    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));

    expect(onChange).toHaveBeenCalledWith('dark');
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
    expect(document.cookie).toContain('fkc-mode=dark');
    const written = cookieWrites.join(' ').toLowerCase();
    expect(written).toContain('fkc-mode=dark');
    expect(written).toContain('path=/');
    expect(written).toContain('samesite=lax');
  });

  it('applyToPage={false} leaves data-mode and the cookie to the app', () => {
    render(<ThemeSwitcher applyToPage={false} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));

    expect(document.documentElement.getAttribute('data-mode')).toBeNull();
    expect(document.cookie).not.toContain('fkc-mode=dark');
  });

  it('system resolves through prefers-color-scheme and follows changes', () => {
    const { media, listeners } = stubMatchMedia(false);
    render(<ThemeSwitcher defaultValue="system" applyToPage />);
    expect(document.documentElement.getAttribute('data-mode')).toBe('light');

    media.matches = true;
    act(() => {
      for (const listener of listeners) listener();
    });

    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
    expect(document.cookie).toContain('fkc-mode=dark');
  });

  it('controlled value is not changed internally but onChange still fires', () => {
    const onChange = vi.fn();
    render(<ThemeSwitcher value="light" onChange={onChange} />);

    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));

    expect(onChange).toHaveBeenCalledWith('dark');
    expect(screen.getByRole('radio', { name: 'Light' }).getAttribute('aria-checked')).toBe('true');
    expect(document.documentElement.getAttribute('data-mode')).toBe('light');
  });
});

describe('ThemeSwitcher — first render and message registry (spec behaviour 3 and 4)', () => {
  it('reads the applied data-mode in an effect after the first render', () => {
    document.documentElement.setAttribute('data-mode', 'dark');
    render(<ThemeSwitcher />);

    expect(screen.getByRole('radio', { name: 'Dark' }).getAttribute('aria-checked')).toBe('true');
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
  });

  it('mode names come from the message registry', () => {
    render(
      <ForgeKCProvider
        texts={{
          'themeSwitcher.light': 'Claro',
          'themeSwitcher.dark': 'Escuro',
          'themeSwitcher.system': 'Sistema'
        }}
      >
        <ThemeSwitcher />
      </ForgeKCProvider>
    );

    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('aria-label'))).toEqual([
      'Claro',
      'Escuro',
      'Sistema'
    ]);
  });

  it('the next-mode label comes from the message registry', () => {
    render(
      <ForgeKCProvider
        texts={{
          'themeSwitcher.dark': 'Escuro',
          'themeSwitcher.next': 'Mudar para {mode}'
        }}
      >
        <ThemeSwitcher variant="toggle" defaultValue="system" />
      </ForgeKCProvider>
    );

    expect(screen.getByRole('button', { name: 'Mudar para Escuro' })).toBeTruthy();
  });

  it('label prop overrides the accessible group name', () => {
    render(<ThemeSwitcher label="Modo de cor" />);
    expect(screen.getByRole('radiogroup', { name: 'Modo de cor' })).toBeTruthy();
  });
});

describe('ThemeSwitcher — audit fixes', () => {
  it('a caller aria-label names the group', () => {
    render(
      <ForgeKCProvider>
        <ThemeSwitcher aria-label="Colour theme" />
      </ForgeKCProvider>
    );
    expect(screen.getByLabelText('Colour theme')).toBeTruthy();
  });
});

describe('ThemeSwitcher — customization contract', () => {
  it('applies variant and size from provider defaults and lets direct props win', () => {
    const config = {
      components: { defaults: { ThemeSwitcher: { variant: 'toggle', size: 'lg' } } }
    };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <ThemeSwitcher />
      </ForgeKCProvider>
    );
    let root = container.querySelector('.fkc-theme-switcher')!;
    expect(root.getAttribute('data-fkc-variant')).toBe('toggle');
    expect(root.getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    const second = render(
      <ForgeKCProvider config={config}>
        <ThemeSwitcher variant="segmented" size="sm" />
      </ForgeKCProvider>
    );
    root = second.container.querySelector('.fkc-theme-switcher')!;
    expect(root.getAttribute('data-fkc-variant')).toBe('segmented');
    expect(root.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.option on each option button', () => {
    render(<ThemeSwitcher classNames={{ option: 'my-option' }} />);
    const options = screen.getAllByRole('radio');
    expect(options.length).toBeGreaterThan(0);
    for (const option of options) expect(option.className).toContain('my-option');
  });

  it('unstyled removes the base class but keeps the consumer className and data-*', () => {
    const { container } = render(
      <ThemeSwitcher unstyled className="my-theme" data-testid="theme" />
    );
    const root = screen.getByTestId('theme');
    expect(root.className).toBe('my-theme');
    expect(root.getAttribute('data-fkc-variant')).toBe('segmented');
    expect(container.querySelector('.fkc-theme-switcher')).toBeNull();
  });

  it('puts style={{ marginTop: 4 }} on the root', () => {
    const { container } = render(<ThemeSwitcher style={{ marginTop: 4 }} />);
    expect((container.querySelector('.fkc-theme-switcher') as HTMLElement).style.marginTop).toBe('4px');
  });
});
