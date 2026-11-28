/**
 * Spec tests — Divider and Spacer (spec/components/Divider.md)
 */
import { describe, it, expect, afterEach } from 'vitest';
import { createRef } from 'react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, cleanup } from '@testing-library/react';
import { Divider, Spacer, ForgeKCProvider } from '../src';

afterEach(cleanup);

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'divider.css'),
  'utf8'
).replace(/\r\n/g, '\n');

const spacerCss = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'spacer.css'),
  'utf8'
).replace(/\r\n/g, '\n');

describe('Divider (spec sections 2-4)', () => {
  it('renders a separator with horizontal orientation and default attributes', () => {
    const { container } = render(<Divider />);
    const root = container.querySelector('.fkc-divider')!;
    expect(root.getAttribute('role')).toBe('separator');
    expect(root.getAttribute('aria-orientation')).toBe('horizontal');
    expect(root.getAttribute('data-fkc-orientation')).toBe('horizontal');
    expect(root.getAttribute('data-fkc-variant')).toBe('solid');
    expect(root.getAttribute('data-fkc-spacing')).toBe('md');
    expect(container.querySelector('.fkc-divider__label')).toBeNull();
  });

  it('vertical orientation flips both the aria and the data attribute', () => {
    const { container } = render(<Divider orientation="vertical" />);
    const root = container.querySelector('.fkc-divider')!;
    expect(root.getAttribute('aria-orientation')).toBe('vertical');
    expect(root.getAttribute('data-fkc-orientation')).toBe('vertical');
  });

  it('variant and spacing map to attributes', () => {
    const { container } = render(<Divider variant="dashed" spacing="none" />);
    const root = container.querySelector('.fkc-divider')!;
    expect(root.getAttribute('data-fkc-variant')).toBe('dashed');
    expect(root.getAttribute('data-fkc-spacing')).toBe('none');
  });

  it('renders the label part with the position modifier', () => {
    const { container } = render(<Divider label="or" />);
    const label = container.querySelector('.fkc-divider__label');
    expect(label!.textContent).toBe('or');
    expect(container.querySelector('.fkc-divider')!.className).not.toContain('--start');

    const { container: c2 } = render(<Divider label="or" labelPosition="start" />);
    expect(c2.querySelector('.fkc-divider')!.className).toContain('fkc-divider--start');
    const { container: c3 } = render(<Divider label="or" labelPosition="end" />);
    expect(c3.querySelector('.fkc-divider')!.className).toContain('fkc-divider--end');
  });

  it('forwards ref, style and rest to the root separator', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Divider ref={ref} data-testid="divider-root" style={{ marginTop: 8 }} className="app-divider" />
    );
    const root = screen.getByTestId('divider-root');
    expect(root).toBe(ref.current);
    expect(root.className).toContain('app-divider');
    expect(root.style.marginTop).toBe('8px');
  });
});

describe('Divider — rule geometry (spec rule 2)', () => {
  it('draws the rule with two line segments so the label breaks it', () => {
    expect(css).toContain('.fkc-divider::before,\n  .fkc-divider::after');
    expect(css).toContain(
      'border-block-start: var(--fkc-divider-thickness, var(--_thickness)) solid var(--fkc-divider-color, var(--_color))'
    );
    expect(css).not.toMatch(/\.fkc-divider \{[^}]*border-block-start:/);
    expect(css).toContain('.fkc-divider:not(:has(.fkc-divider__label))::after');
    expect(css).toContain('.fkc-divider[data-fkc-variant="dashed"]::before');
    expect(css).toContain('.fkc-divider[data-fkc-variant="dotted"]::before');
  });

  it('keeps the vertical minimum size from the token', () => {
    expect(css).toMatch(
      /\[data-fkc-orientation="vertical"\] \{[^}]*min-block-size: var\(--fkc-divider-min-h, var\(--_min-h\)\)/
    );
  });

  it('scopes the start and end label modifiers to horizontal dividers', () => {
    expect(css).toContain('[data-fkc-orientation="horizontal"].fkc-divider--start');
    expect(css).toContain('[data-fkc-orientation="horizontal"].fkc-divider--end');
  });
});

describe('Divider — spacing axis (spec rule 4)', () => {
  it('maps spacing to block margins horizontally and inline margins vertically', () => {
    expect(css).toContain('margin-block: var(--fkc-divider-space, var(--_space))');
    expect(css).toContain('margin-inline: var(--fkc-divider-space, var(--_space))');
    expect(css).toMatch(
      /\[data-fkc-orientation="vertical"\] \{[^}]*margin-inline: var\(--fkc-divider-space, var\(--_space\)\)/
    );
  });

  it('takes the line thickness from a size token instead of a literal', () => {
    expect(css).toContain('--_thickness: var(--fkc-stroke-1)');
    expect(css).not.toContain('--fkc-divider-thickness: 1px');
  });
});

describe('Divider — label overflow (spec rule 6)', () => {
  it('lets a long label shrink and wrap instead of widening the container', () => {
    expect(css).toMatch(/\.fkc-divider__label \{[^}]*min-inline-size: 0/);
    expect(css).toMatch(/\.fkc-divider__label \{[^}]*overflow-wrap: anywhere/);
  });
});

describe('Divider — high contrast (spec rule 8)', () => {
  it('keeps the rule visible in forced-colors mode', () => {
    expect(css).toContain('@media (forced-colors: active)');
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('--fkc-divider-color: CanvasText');
  });
});

describe('Spacer (spec sections 2-4)', () => {
  it('renders an empty element with the default size', () => {
    const { container } = render(<Spacer />);
    const root = container.querySelector('.fkc-spacer')!;
    expect(root.tagName).toBe('DIV');
    expect(root.getAttribute('data-fkc-size')).toBe('md');
    expect(root.textContent).toBe('');
  });

  it('size prop maps to the attribute', () => {
    const { container } = render(<Spacer size="lg" />);
    expect(container.querySelector('.fkc-spacer')!.getAttribute('data-fkc-size')).toBe('lg');
  });
});

describe('Spacer — audit fixes', () => {
  it('is hidden from assistive technology (spec: aria-hidden)', () => {
    const { container } = render(<Spacer size="lg" />);
    expect(container.firstElementChild!.getAttribute('aria-hidden')).toBe('true');
  });

  it('owns its stylesheet separate from the Divider', () => {
    expect(css).not.toContain('.fkc-spacer');
    expect(spacerCss).toMatch(/\.fkc-spacer\s*\{/);
    expect(spacerCss).toContain('.fkc-spacer[data-fkc-size="lg"]');
    expect(spacerCss).toContain('--fkc-spacer-lg: var(--fkc-space-8)');
  });
});

describe('Divider — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { Divider: { orientation: 'vertical', variant: 'dashed' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Divider data-testid="root" />
      </ForgeKCProvider>
    );
    let el = screen.getByTestId('root');
    expect(el.getAttribute('aria-orientation')).toBe('vertical');
    expect(el.getAttribute('data-fkc-variant')).toBe('dashed');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Divider data-testid="root" orientation="horizontal" />
      </ForgeKCProvider>
    );
    expect(screen.getByTestId('root').getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('puts classNames.label on the label part', () => {
    const { container } = render(<Divider label="or" classNames={{ label: 'part-class' }} />);
    expect(container.querySelector('.fkc-divider__label')!.className).toBe(
      'fkc-divider__label part-class'
    );
  });

  it('unstyled removes the base class but keeps role and data attributes', () => {
    const { container } = render(<Divider unstyled className="app" />);
    const root = container.firstElementChild!;
    expect(root.className).toBe('app');
    expect(root.className).not.toContain('fkc-divider');
    expect(root.getAttribute('role')).toBe('separator');
    expect(root.getAttribute('data-fkc-orientation')).toBe('horizontal');
  });

  it('forwards style to the root', () => {
    render(<Divider data-testid="root" style={{ marginTop: 8 }} />);
    expect((screen.getByTestId('root') as HTMLElement).style.marginTop).toBe('8px');
  });
});
