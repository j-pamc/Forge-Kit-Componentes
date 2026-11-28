/**
 * Spec tests — Typography family (spec/components/Typography.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { Text, Heading, Label, Link, Kbd, Code } from '../src';

afterEach(cleanup);

describe('Text', () => {
  it('renders the default element with the class and default attributes', () => {
    const { container } = render(<Text>Body copy</Text>);
    const el = container.querySelector('.fkc-text')!;
    expect(el.tagName).toBe('P');
    expect(el.getAttribute('data-fkc-size')).toBe('md'); // size always rendered (house pattern)
    expect(el.hasAttribute('data-fkc-color')).toBe(false); // color only when non-default
    expect(el.hasAttribute('data-fkc-truncate')).toBe(false);
  });

  it('size, color and truncate map to data attributes; as picks the element', () => {
    const { container } = render(
      <Text as="span" size="sm" color="muted" truncate>
        Long line
      </Text>
    );
    const el = container.querySelector('.fkc-text')!;
    expect(el.tagName).toBe('SPAN');
    expect(el.getAttribute('data-fkc-size')).toBe('sm');
    expect(el.getAttribute('data-fkc-color')).toBe('muted');
    expect(el.hasAttribute('data-fkc-truncate')).toBe(true);
  });

  it('lines above one clamps with the --fkc-text-lines custom property', () => {
    const { container } = render(<Text lines={3}>Wrapped copy</Text>);
    const el = container.querySelector('.fkc-text') as HTMLElement;
    expect(el.style.getPropertyValue('--fkc-text-lines')).toBe('3');
    expect(el.getAttribute('data-fkc-lines')).toBe('3');
  });

  it('truncate alone keeps the single-line attribute and no lines attribute', () => {
    const { container } = render(<Text truncate>Long line</Text>);
    const el = container.querySelector('.fkc-text') as HTMLElement;
    expect(el.hasAttribute('data-fkc-truncate')).toBe(true);
    expect(el.hasAttribute('data-fkc-lines')).toBe(false);
  });

  it('lines={1} behaves like truncate', () => {
    const { container } = render(<Text lines={1}>Long line</Text>);
    const el = container.querySelector('.fkc-text') as HTMLElement;
    expect(el.hasAttribute('data-fkc-truncate')).toBe(true);
    expect(el.hasAttribute('data-fkc-lines')).toBe(false);
  });
});

describe('Heading', () => {
  it('level is the element; size is independent and optional', () => {
    render(<Heading level={2}>Title</Heading>);
    expect(screen.getByRole('heading', { level: 2 }).className).toContain('fkc-heading');
    expect(
      screen.getByRole('heading', { level: 2 }).hasAttribute('data-fkc-size')
    ).toBe(false);

    render(<Heading level={4} size="lg">Sub</Heading>);
    const h4 = screen.getByRole('heading', { level: 4 });
    expect(h4.getAttribute('data-fkc-size')).toBe('lg');
  });
});

describe('Label', () => {
  it('renders a phrasing span with the size attribute', () => {
    const { container } = render(<Label size="sm">Field</Label>);
    const el = container.querySelector('.fkc-label')!;
    expect(el.tagName).toBe('SPAN');
    expect(el.getAttribute('data-fkc-size')).toBe('sm');
    expect(el.textContent).toBe('Field');
  });
});

describe('Link', () => {
  it('renders a plain anchor', () => {
    render(<Link href="/docs">Docs</Link>);
    const a = screen.getByRole('link', { name: 'Docs' });
    expect(a.className).toContain('fkc-link');
    expect(a.getAttribute('href')).toBe('/docs');
    expect(a.hasAttribute('data-fkc-external')).toBe(false);
  });

  it('external secures the new-tab attributes', () => {
    render(
      <Link href="https://example.com" external>
        Site
      </Link>
    );
    const a = screen.getByRole('link', { name: 'Site' });
    expect(a.getAttribute('target')).toBe('_blank');
    expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    expect(a.hasAttribute('data-fkc-external')).toBe(true);
  });

  it('asChild merges href and classes into the single child', () => {
    render(
      <Link href="/x" asChild>
        <a className="custom">Go</a>
      </Link>
    );
    const a = screen.getByRole('link', { name: 'Go' });
    expect(a.tagName).toBe('A');
    expect(a.getAttribute('href')).toBe('/x');
    expect(a.className).toContain('fkc-link');
    expect(a.className).toContain('custom');
    expect(a.className.split(' ').length).toBe(2); // no duplicate wrapper element
  });
});

describe('Kbd', () => {
  it('renders Ctrl+K on other platforms and the ⌘ symbol on mac (Mod key)', () => {
    const { container, unmount } = render(<Kbd keys={['Mod', 'K']} platform="other" />);
    expect(container.querySelector('.fkc-kbd')!.textContent).toBe('Ctrl+K');
    unmount();

    render(<Kbd keys={['Mod', 'K']} platform="mac" />);
    expect(document.querySelector('.fkc-kbd')!.textContent).toBe('⌘K');
  });

  it('explicit keys join with + on both platforms', () => {
    const { container, unmount } = render(<Kbd keys={['Shift', 'Enter']} platform="other" />);
    expect(container.querySelector('.fkc-kbd')!.textContent).toBe('Shift+Enter');
    unmount();
    render(<Kbd keys={['Shift', 'Enter']} platform="mac" />);
    expect(document.querySelector('.fkc-kbd')!.textContent).toBe('Shift+Enter');
  });
});

describe('Code', () => {
  it('renders inline code with its class', () => {
    const { container } = render(<Code>npm run build</Code>);
    const el = container.querySelector('.fkc-code')!;
    expect(el.tagName).toBe('CODE');
    expect(el.textContent).toBe('npm run build');
  });
});

describe('Heading — audit fixes', () => {
  it('never renders a level outside h1-h6 and balances wrapped lines', async () => {
    const { render: r, cleanup: c } = await import('@testing-library/react');
    const { Heading } = await import('../src');
    const { readFileSync } = await import('node:fs');
    const path = await import('node:path');
    const view = r(<Heading level={7 as never}>Title</Heading>);
    expect(view.container.querySelector('h6')).toBeTruthy();
    c();
    const low = r(<Heading level={0 as never}>Title</Heading>);
    expect(low.container.querySelector('h1')).toBeTruthy();
    c();
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'typography.css'), 'utf8');
    expect(css).toContain('text-wrap: balance');
  });
});

describe('Kbd — audit fixes', () => {
  it('Mod only glues to the key that follows it on mac, and matching ignores case', () => {
    const { container, unmount } = render(<Kbd keys={['Shift', 'mod', 'K']} platform="mac" />);
    expect(container.querySelector('.fkc-kbd')!.textContent).toBe('Shift+⌘K');
    unmount();
    const other = render(<Kbd keys={['cmd', 'K']} platform="other" />);
    expect(other.container.querySelector('.fkc-kbd')!.textContent).toBe('Ctrl+K');
  });
});

describe('Link — audit fixes', () => {
  it('asChild keeps the wrapper className and degrades to an anchor for a non-element child', async () => {
    const { render: r, cleanup: c } = await import('@testing-library/react');
    const { Link } = await import('../src');
    const withChild = r(
      <Link asChild href="/x" className="wrapper">
        <a className="child">go</a>
      </Link>
    );
    const anchor = withChild.container.querySelector('a')!;
    expect(anchor.className.split(' ')).toEqual(expect.arrayContaining(['fkc-link', 'wrapper', 'child']));
    c();
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fallback = r(
      <Link asChild href="/y">
        plain text
      </Link>
    );
    expect(fallback.container.querySelector('a')!.textContent).toBe('plain text');
    spy.mockRestore();
    c();
  });
});

describe('Kbd and Link — audit BG4', () => {
  it('detects the platform from userAgentData with a navigator.platform fallback', async () => {
    const { currentPlatform } = await import('../src/Kbd');
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    const originalUA = nav.userAgentData;
    const originalPlatform = nav.platform;
    try {
      Object.defineProperty(nav, 'userAgentData', {
        configurable: true,
        value: { platform: 'MacIntel' }
      });
      expect(currentPlatform()).toBe('mac');
      Object.defineProperty(nav, 'userAgentData', {
        configurable: true,
        value: undefined
      });
      Object.defineProperty(nav, 'platform', { configurable: true, value: 'Win32' });
      expect(currentPlatform()).toBe('other');
    } finally {
      Object.defineProperty(nav, 'userAgentData', { configurable: true, value: originalUA });
      Object.defineProperty(nav, 'platform', { configurable: true, value: originalPlatform });
    }
  });

  it('Kbd forwards ref, style and rest attributes', () => {
    const ref = { current: null as HTMLElement | null };
    render(
      <Kbd keys={['K']} platform="other" ref={ref} style={{ opacity: 0.5 }} data-testid="kbd">
        hidden
      </Kbd>
    );
    const el = screen.getByTestId('kbd');
    expect(el.tagName).toBe('KBD');
    expect(ref.current).toBe(el);
    expect(el.style.opacity).toBe('0.5');
  });

  it('external links show the external-link Icon, not a CSS glyph', async () => {
    const { container } = render(
      <Link href="https://example.com" external>
        Site
      </Link>
    );
    expect(container.querySelector('.fkc-link__external.fkc-icon')).toBeTruthy();
    const { readFileSync: read } = await import('node:fs');
    const { default: nodePath } = await import('node:path');
    const css = read(
      nodePath.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'typography.css'),
      'utf8'
    );
    expect(css).not.toMatch(/data-fkc-external\]\s*::after/);
  });

  it('asChild keeps the child href and className instead of overwriting them', () => {
    render(
      <Link href="/fallback" asChild className="wrapper" style={{ color: 'red' }}>
        <a href="/child" className="child">
          Go
        </a>
      </Link>
    );
    const link = screen.getByRole('link', { name: 'Go' });
    expect(link.getAttribute('href')).toBe('/child');
    expect(link.className.split(' ')).toEqual(expect.arrayContaining(['fkc-link', 'wrapper', 'child']));
  });
});

describe('Label — audit fixes', () => {
  it('css lets a long identifier wrap inside a narrow container', async () => {
    const { readFileSync } = await import('node:fs');
    const path = await import('node:path');
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'typography.css'), 'utf8');
    expect(css).toMatch(/\.fkc-label \{[^}]*overflow-wrap: anywhere/);
  });
});

describe('Text — audit fixes', () => {
  it('normalises line counts to whole numbers and ignores 0 or NaN', async () => {
    const { render: r, cleanup: c } = await import('@testing-library/react');
    const { Text } = await import('../src');
    const fractional = r(<Text lines={2.5}>x</Text>);
    expect(fractional.container.firstElementChild!.getAttribute('data-fkc-lines')).toBe('2');
    c();
    const zero = r(<Text lines={0}>x</Text>);
    expect(zero.container.firstElementChild!.hasAttribute('data-fkc-lines')).toBe(false);
    c();
    const nan = r(<Text lines={Number.NaN}>x</Text>);
    expect(nan.container.firstElementChild!.hasAttribute('data-fkc-lines')).toBe(false);
    c();
  });
});
