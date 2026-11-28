/**
 * Spec tests — Sparkline (spec/components/Sparkline.md; contract: src/Sparkline/component.json)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Sparkline } from '../src/entries/charts';
import { ForgeKCProvider } from '../src';

afterEach(cleanup);

describe('Sparkline — accessible name', () => {
  it('is an image named by label, count, first, last, lowest and highest', () => {
    render(<Sparkline label="Visits" values={[3, 9, 1, 5]} />);
    expect(screen.getByRole('img', { name: 'Visits: 4 values, from 3 to 5, lowest 1, highest 9' })).toBeTruthy();
  });

  it('formats the numbers with formatValue', () => {
    render(<Sparkline label="Revenue" values={[1, 2]} formatValue={(value) => `${value} €`} />);
    expect(screen.getByRole('img', { name: 'Revenue: 2 values, from 1 € to 2 €, lowest 1 €, highest 2 €' })).toBeTruthy();
  });

  it('hides the marks from assistive technology and is not focusable', () => {
    const { container } = render(<Sparkline label="Visits" values={[1, 2, 3]} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('tabindex')).toBeNull();
    expect(container.querySelector('svg [role]')).toBeNull();
    expect(container.querySelector('svg [aria-hidden="true"]')).not.toBeNull();
  });
});

describe('Sparkline — values', () => {
  it('ignores values that are not finite numbers', () => {
    render(<Sparkline label="V" values={[1, Number.NaN, 3, Number.POSITIVE_INFINITY]} />);
    expect(screen.getByRole('img', { name: 'V: 2 values, from 1 to 3, lowest 1, highest 3' })).toBeTruthy();
  });

  it('renders the empty text and no svg when nothing is finite', () => {
    const { container } = render(<Sparkline label="V" values={[Number.NaN]} />);
    expect(screen.getByText('No data').tagName.toLowerCase()).toBe('span');
    expect(container.querySelector('svg')).toBeNull();
  });

  it('a series with one distinct value is a flat line at mid height', () => {
    const { container } = render(<Sparkline label="V" values={[4, 4, 4]} height={40} />);
    const ys = [...(container.querySelector('path.fkc-sparkline__line')!.getAttribute('d') ?? '').matchAll(/[ML] ([\d.]+) ([\d.]+)/g)].map((match) => Number(match[2]));
    expect(new Set(ys).size).toBe(1);
    expect(ys[0]).toBeCloseTo(20, 0);
  });
});

describe('Sparkline — types', () => {
  it('line draws one path and a marker on the last point', () => {
    const { container } = render(<Sparkline label="V" values={[1, 3, 2]} />);
    expect(container.querySelectorAll('path.fkc-sparkline__line')).toHaveLength(1);
    expect(container.querySelector('.fkc-sparkline__end')).not.toBeNull();
    expect(container.querySelector('.fkc-sparkline__area')).toBeNull();
  });

  it('area adds a filled path', () => {
    const { container } = render(<Sparkline label="V" type="area" values={[1, 3, 2]} />);
    expect(container.querySelector('.fkc-sparkline__area')).not.toBeNull();
  });

  it('bar draws one rect per value and negative values hang below the zero line', () => {
    const { container } = render(<Sparkline label="V" type="bar" values={[2, -1, 3]} height={40} />);
    const bars = [...container.querySelectorAll('rect.fkc-sparkline__bar')];
    expect(bars).toHaveLength(3);
    const zero = Number(container.querySelector('line.fkc-sparkline__zero')!.getAttribute('y1'));
    const negative = bars[1]!;
    expect(Number(negative.getAttribute('y'))).toBeCloseTo(zero, 1);
    const positive = bars[0]!;
    expect(Number(positive.getAttribute('y')) + Number(positive.getAttribute('height'))).toBeCloseTo(zero, 1);
  });

  it('reduces more values than maxPoints but the name still describes the full series', () => {
    const values = Array.from({ length: 500 }, (_, index) => (index === 250 ? 100 : 1));
    const { container } = render(<Sparkline label="V" values={values} maxPoints={20} />);
    const drawn = (container.querySelector('path.fkc-sparkline__line')!.getAttribute('d') ?? '').match(/[ML] /g) ?? [];
    expect(drawn).toHaveLength(20);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('V: 500 values, from 1 to 1, lowest 1, highest 100');
  });
});

describe('Sparkline — size and styles', () => {
  it('sizes through custom properties, never with a literal width attribute that can overflow', () => {
    const { container } = render(<Sparkline label="V" values={[1, 2]} width={200} height={50} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('viewBox')).toBe('0 0 200 50');
    expect((svg as unknown as HTMLElement).style.getPropertyValue('--fkc-sparkline-width')).toBe('200px');
    expect((svg as unknown as HTMLElement).style.getPropertyValue('--fkc-sparkline-height')).toBe('50px');
  });

  it('the stylesheet limits the width, uses system colours under forced colors and no literal colours', () => {
    const root = path.join(__dirname, '..', '..', '..');
    const css = readFileSync(path.join(root, 'packages/styles/src/components/sparkline.css'), 'utf8');
    expect(css).toMatch(/max-inline-size:\s*100%/);
    expect(css).toMatch(/forced-colors: active[\s\S]*CanvasText/);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(css).toContain('@layer fkc.components');
  });
});

describe('Sparkline — empty state root props', () => {
  it('keeps className, style and rest on the root when values are empty', () => {
    const { container } = render(
      <Sparkline
        label="V"
        values={[]}
        className="mine"
        style={{ marginTop: '4px' }}
        data-testid="spark"
        id="empty-spark"
      />
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.tagName.toLowerCase()).toBe('span');
    expect(root.textContent).toBe('No data');
    expect(root.className).toContain('mine');
    expect(root.className).toContain('fkc-sparkline__empty');
    expect(root.style.marginTop).toBe('4px');
    expect(root.getAttribute('data-testid')).toBe('spark');
    expect(root.id).toBe('empty-spark');
    expect(container.querySelector('svg')).toBeNull();
  });

  it('keeps the same root props when no value is finite', () => {
    const { container } = render(
      <Sparkline label="V" values={[Number.NaN]} className="mine" data-testid="spark" />
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain('mine');
    expect(root.getAttribute('data-testid')).toBe('spark');
    expect(screen.getByText('No data')).toBe(root);
  });
});

describe('Sparkline — maxPoints validation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('warns once in dev and ignores a non-positive maxPoints', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const values = Array.from({ length: 300 }, (_, index) => index);
    const { container } = render(<Sparkline label="V" values={values} maxPoints={0} />);
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]![0])).toContain('maxPoints');
    const drawn = (container.querySelector('path.fkc-sparkline__line')!.getAttribute('d') ?? '').match(/[ML] /g) ?? [];
    expect(drawn).toHaveLength(120);
  });

  it('warns once in dev and ignores a fractional maxPoints', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<Sparkline label="V" values={[1, 2, 3]} maxPoints={1.5} />);
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]![0])).toContain('maxPoints');
  });

  it('does not warn for a positive integer', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<Sparkline label="V" values={[1, 2, 3]} maxPoints={2} />);
    expect(error).not.toHaveBeenCalled();
  });
});

describe('Sparkline — customization contract', () => {
  it('applies type from the provider defaults, and a prop overrides it', () => {
    const config = { components: { defaults: { Sparkline: { type: 'bar' } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Sparkline label="V" values={[1, 2, 3]} />
      </ForgeKCProvider>
    );
    expect(container.querySelectorAll('rect.fkc-sparkline__bar')).toHaveLength(3);
    unmount();

    const { container: second } = render(
      <ForgeKCProvider config={config}>
        <Sparkline label="V" values={[1, 2, 3]} type="line" />
      </ForgeKCProvider>
    );
    expect(second.querySelector('path.fkc-sparkline__line')).toBeTruthy();
    expect(second.querySelector('rect.fkc-sparkline__bar')).toBeNull();
  });

  it('puts classNames.line on the line part', () => {
    const { container } = render(
      <Sparkline label="V" values={[1, 2, 3]} classNames={{ line: 'my-line' }} />
    );
    expect(container.querySelector('.fkc-sparkline__line')!.getAttribute('class')).toContain('my-line');
  });

  it('unstyled removes the fkc classes but keeps data attributes and consumer classes', () => {
    const { container } = render(
      <Sparkline
        unstyled
        className="app-spark"
        label="V"
        values={[1, 2, 3]}
        data-testid="spark"
      />
    );
    const root = container.querySelector('svg') as SVGSVGElement;
    expect(root.getAttribute('class')).toBe('app-spark');
    expect(root.getAttribute('data-testid')).toBe('spark');
    expect(root.getAttribute('role')).toBe('img');
    expect(container.querySelector('.fkc-sparkline')).toBeNull();
    expect(container.querySelector('.fkc-sparkline__line')).toBeNull();
  });

  it('puts style on the root and color on the component token', () => {
    const { container } = render(
      <Sparkline label="V" values={[1, 2, 3]} style={{ marginTop: 4 }} color="--brand-ink" />
    );
    const root = container.querySelector('svg') as SVGSVGElement;
    expect(root.style.marginTop).toBe('4px');
    expect(root.style.getPropertyValue('--fkc-sparkline-fg')).toBe('var(--brand-ink)');
  });
});
