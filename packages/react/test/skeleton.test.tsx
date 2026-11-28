/**
 * Spec tests — Skeleton (spec/components/Skeleton.md)
 */
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, cleanup } from '@testing-library/react';
import { Skeleton, SkeletonCard, SkeletonTableRow, SkeletonList, ForgeKCProvider } from '../src';

afterEach(cleanup);

describe('Skeleton (spec sections 2-4)', () => {
  it('is always decorative: aria-hidden on every root', () => {
    const { container } = render(<Skeleton />);
    const root = container.querySelector('.fkc-skeleton')!;
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.getAttribute('data-fkc-variant')).toBe('text'); // default
    expect(root.hasAttribute('data-fkc-static')).toBe(false); // animation default on
  });

  it('variant and animation flag map to attributes', () => {
    const { container, unmount } = render(<Skeleton variant="circle" animation={false} />);
    const root = container.querySelector('.fkc-skeleton')!;
    expect(root.getAttribute('data-fkc-variant')).toBe('circle');
    expect(root.getAttribute('data-fkc-static')).toBe('');
    unmount();
    render(<Skeleton variant="rect" />);
    expect(
      document.querySelector('.fkc-skeleton')!.getAttribute('data-fkc-variant')
    ).toBe('rect');
  });

  it('custom width and height land in the inline style', () => {
    const { container } = render(<Skeleton variant="rect" width="8rem" height="2rem" />);
    const root = container.querySelector('.fkc-skeleton') as HTMLElement;
    expect(root.style.inlineSize).toBe('8rem');
    expect(root.style.blockSize).toBe('2rem');
  });
});

describe('Skeleton compounds (spec section 3)', () => {
  it('SkeletonCard renders the wrapper and the requested number of primitives', () => {
    const { container } = render(<SkeletonCard lines={4} />);
    expect(container.querySelector('.fkc-skeleton__card')).toBeTruthy();
    expect(container.querySelectorAll('.fkc-skeleton')).toHaveLength(4);
    expect(container.querySelector('.fkc-skeleton')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('SkeletonTableRow renders rows × columns cells', () => {
    const { container } = render(
      <table>
        <tbody>
          <SkeletonTableRow rows={2} columns={3} />
        </tbody>
      </table>
    );
    expect(container.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(container.querySelectorAll('tbody td')).toHaveLength(6);
    expect(container.querySelectorAll('.fkc-skeleton')).toHaveLength(6);
  });

  it('SkeletonList renders the requested lines as text variants', () => {
    const { container } = render(<SkeletonList lines={5} />);
    const lines = container.querySelectorAll('.fkc-skeleton');
    expect(lines).toHaveLength(5);
    lines.forEach((el) => expect(el.getAttribute('data-fkc-variant')).toBe('text'));
  });

  it('compounds only render skeleton primitives (no stray content)', () => {
    const { container } = render(<SkeletonCard lines={2} />);
    container.querySelectorAll('.fkc-skeleton, .fkc-skeleton__card').forEach((el) => {
      expect(el.textContent).toBe('');
    });
  });
});

describe('Skeleton — audit fixes', () => {
  it('SkeletonCard paints nothing for a count below one and caps a runaway count', () => {
    const none = render(<SkeletonCard lines={0} />);
    expect(none.container.firstElementChild).toBeNull();
    none.unmount();
    const negative = render(<SkeletonCard lines={-3} />);
    expect(negative.container.firstElementChild).toBeNull();
    negative.unmount();
    // Just above the cap of 50 — enough to prove the count is bounded.
    const many = render(<SkeletonCard lines={51} />);
    expect(many.container.querySelectorAll('.fkc-skeleton').length).toBe(50);
  });

  it('css: the circle is square and the pulse stops under reduced motion', () => {
    const source = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'skeleton.css'), 'utf8');
    expect(source).toMatch(/data-fkc-variant="circle"\] \{[^}]*aspect-ratio: 1/);
    expect(source).toContain('@media (prefers-reduced-motion: reduce)');
  });
});

describe('SkeletonList and SkeletonTableRow — audit fixes', () => {
  // Legitimately heavy: the capped table is still 100 rows × 20 cells, so give the
  // bound-check room to render under a loaded machine.
  it('bound their counts', () => {
    // Counts are kept just past the caps (50 lines, 100 rows, 20 columns) so the
    // bounding is still proved without large fixtures on a busy worker.
    const list = render(<SkeletonList lines={51} />);
    expect(list.container.querySelectorAll('.fkc-skeleton')).toHaveLength(50);
    list.unmount();
    const negative = render(<SkeletonList lines={-2} />);
    expect(negative.container.querySelectorAll('.fkc-skeleton')).toHaveLength(0);
    negative.unmount();
    const rows = render(
      <table>
        <tbody>
          <SkeletonTableRow rows={101} columns={21} />
        </tbody>
      </table>
    );
    expect(rows.container.querySelectorAll('tr')).toHaveLength(100);
    expect(rows.container.querySelectorAll('tr:first-child td')).toHaveLength(20);
  }, 15000);
});

describe('Skeleton — one component, every preset (spec section 2)', () => {
  it('preset maps to data-fkc-preset and keeps the primitive variant', () => {
    const { container, unmount } = render(<Skeleton preset="circle" animated={false} />);
    const root = container.querySelector('.fkc-skeleton')!;
    expect(root.getAttribute('data-fkc-preset')).toBe('circle');
    expect(root.getAttribute('data-fkc-variant')).toBe('circle');
    expect(root.getAttribute('data-fkc-static')).toBe('');
    unmount();
    const rect = render(<Skeleton preset="rect" />);
    expect(rect.container.querySelector('.fkc-skeleton')!.getAttribute('data-fkc-preset')).toBe('rect');
  });

  it('text preset paints the requested lines, each decorative', () => {
    const { container } = render(<Skeleton preset="text" lines={3} />);
    const lines = container.querySelectorAll('.fkc-skeleton');
    expect(lines).toHaveLength(3);
    lines.forEach((el) => {
      expect(el.getAttribute('data-fkc-variant')).toBe('text');
      expect(el.getAttribute('aria-hidden')).toBe('true');
    });
  });

  it('circle uses the requested width for both sides; radius is forwarded', () => {
    const { container } = render(<Skeleton preset="circle" width="3rem" radius="var(--fkc-radius-lg)" />);
    const root = container.querySelector('.fkc-skeleton') as HTMLElement;
    expect(root.style.inlineSize).toBe('3rem');
    expect(root.style.blockSize).toBe('3rem');
    expect(root.style.borderRadius).toBe('var(--fkc-radius-lg)');
  });

  it('card preset: 16/9 media block + title + two text lines', () => {
    const { container } = render(<Skeleton preset="card" />);
    const card = container.querySelector('.fkc-skeleton__card')!;
    expect(card.getAttribute('data-fkc-preset')).toBe('card');
    expect(card.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('.fkc-skeleton__media')).toHaveLength(1);
    expect((container.querySelector('.fkc-skeleton__media') as HTMLElement).style.aspectRatio).toBe('16 / 9');
    expect(container.querySelectorAll('.fkc-skeleton__title')).toHaveLength(1);
    expect(container.querySelectorAll('.fkc-skeleton__line')).toHaveLength(2);
    expect(container.querySelectorAll('.fkc-skeleton')).toHaveLength(4);
  });

  it('card preset adds one avatar circle when asked', () => {
    const { container } = render(<Skeleton preset="card" avatar lines={1} />);
    expect(container.querySelectorAll('.fkc-skeleton__avatar')).toHaveLength(1);
    expect(container.querySelector('.fkc-skeleton__avatar')!.getAttribute('data-fkc-variant')).toBe('circle');
    expect(container.querySelectorAll('.fkc-skeleton__line')).toHaveLength(1);
  });

  it('list preset: rows with an optional avatar circle and two lines each', () => {
    const { container } = render(<Skeleton preset="list" rows={2} avatar />);
    expect(container.querySelectorAll('.fkc-skeleton__row')).toHaveLength(2);
    expect(container.querySelectorAll('.fkc-skeleton__avatar')).toHaveLength(2);
    expect(container.querySelectorAll('.fkc-skeleton__line')).toHaveLength(4);
    container.querySelectorAll('.fkc-skeleton').forEach((el) =>
      expect(el.getAttribute('aria-hidden')).toBe('true')
    );
  });

  it('table-row preset: rows × columns cells with varied widths inside a table', () => {
    const { container } = render(
      <table>
        <tbody>
          <Skeleton preset="table-row" rows={2} columns={3} />
        </tbody>
      </table>
    );
    expect(container.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(container.querySelectorAll('tbody td')).toHaveLength(6);
    const cells = [...container.querySelectorAll('.fkc-skeleton__cell')] as HTMLElement[];
    expect(cells).toHaveLength(6);
    expect(new Set(cells.map((cell) => cell.style.inlineSize)).size).toBeGreaterThan(1);
  });

  // Legitimately heavy: three composites render their full capped counts (100 rows,
  // 100 lines) in one test, which can exceed the 5 s default under load.
  it('composites honour data-fkc-static and bounded counts', () => {
    const staticCard = render(<Skeleton preset="card" animated={false} />);
    expect(staticCard.container.querySelector('.fkc-skeleton__card')!.hasAttribute('data-fkc-static')).toBe(true);
    staticCard.unmount();
    const cappedList = render(<Skeleton preset="list" rows={101} lines={101} />);
    expect(cappedList.container.querySelectorAll('.fkc-skeleton__row')).toHaveLength(100);
    const cappedLines = render(<Skeleton preset="list" rows={2} lines={101} />);
    expect(cappedLines.container.querySelectorAll('.fkc-skeleton__line')).toHaveLength(100);
  }, 15000);

  it('deprecated wrappers delegate to their preset', () => {
    const card = render(<SkeletonCard lines={4} />);
    expect(card.container.querySelector('.fkc-skeleton__card')!.getAttribute('data-fkc-preset')).toBe('card');
    card.unmount();
    const list = render(<SkeletonList lines={2} />);
    expect(list.container.querySelector('.fkc-skeleton__list')!.getAttribute('data-fkc-preset')).toBe('list');
    list.unmount();
    const table = render(
      <table>
        <tbody>
          <SkeletonTableRow rows={1} columns={2} />
        </tbody>
      </table>
    );
    expect(table.container.querySelector('tr')!.getAttribute('data-fkc-preset')).toBe('table-row');
  });

  it('css: a 1.4s shimmer (not a pulse), token stroke and static reduced motion', () => {
    const source = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'skeleton.css'), 'utf8');
    expect(source).toMatch(/animation:\s*fkc-skeleton-shimmer\s+var\(--fkc-skeleton-duration,\s*var\(--_duration\)\)/);
    expect(source).toContain('--_duration: 1.4s;');
    expect(source).toContain('linear-gradient');
    expect(source).not.toContain('fkc-skeleton-pulse');
    expect(source).toContain('var(--fkc-stroke-1)');
    expect(source).not.toMatch(/border:\s*1px/);
    expect(source).toContain('@media (prefers-reduced-motion: reduce)');
    expect(source).toContain('[data-fkc-preset=');
  });
});

describe('Skeleton — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { Skeleton: { preset: 'circle' } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Skeleton />
      </ForgeKCProvider>
    );
    expect(container.querySelector('.fkc-skeleton')!.getAttribute('data-fkc-preset')).toBe('circle');
    unmount();

    const other = render(
      <ForgeKCProvider config={config}>
        <Skeleton preset="rect" />
      </ForgeKCProvider>
    );
    expect(other.container.querySelector('.fkc-skeleton')!.getAttribute('data-fkc-preset')).toBe(
      'rect'
    );
  });

  it('puts classNames.title on the title part', () => {
    const { container } = render(
      <Skeleton preset="card" classNames={{ title: 'part-class' }} />
    );
    expect(container.querySelector('.fkc-skeleton__title')!.className).toBe(
      'fkc-skeleton fkc-skeleton__title part-class'
    );
  });

  it('unstyled removes the base class but keeps data attributes', () => {
    const { container } = render(<Skeleton unstyled className="app" />);
    const root = container.firstElementChild!;
    expect(root.className).toBe('app');
    expect(root.className).not.toContain('fkc-skeleton');
    expect(root.getAttribute('data-fkc-preset')).toBe('text');
    expect(root.getAttribute('aria-hidden')).toBe('true');
  });

  it('forwards style to the root', () => {
    const { container } = render(<Skeleton style={{ marginTop: 4 }} />);
    expect((container.firstElementChild as HTMLElement).style.marginTop).toBe('4px');
  });

  it('feeds a surface colour to --fkc-skeleton-bg', () => {
    const { container } = render(<Skeleton background="#123456" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-skeleton-bg')).toBe('#123456');
  });
});
