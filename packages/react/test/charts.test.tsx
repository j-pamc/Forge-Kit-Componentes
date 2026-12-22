/**
 * Spec tests — Charts (spec/components/Charts.md; contract: src/Charts/component.json)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import type { CSSProperties } from 'react';
import { render, screen, fireEvent, cleanup, within, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Charts } from '../src/entries/charts';
import { extent } from '../src/Charts/data';
import { ChartsExporter } from '../src/Charts/export';
import * as main from '../src';
import { ForgeKCProvider } from '../src';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const ROWS = [
  { week: 'W1', done: 4, open: 2 },
  { week: 'W2', done: 7, open: 3 },
  { week: 'W3', done: 5, open: 6 }
];
const BASE = { title: 'Tasks per week', data: ROWS, x: 'week', y: 'done' } as const;

describe('Charts — entry and shape of the API', () => {
  it('lives in the charts entry and no longer in the main entry (ADR-0006)', () => {
    expect(typeof Charts).toBe('object');
    expect((main as Record<string, unknown>).Charts).toBeUndefined();
    expect((main as Record<string, unknown>).Sparkline).toBeUndefined();
  });

  it('series are the y fields in order, labelled by series[].label or the field name', () => {
    render(
      <Charts
        type="bar"
        {...BASE}
        y={['done', 'open']}
        series={[{ key: 'done', label: 'Completed' }]}
        showTable
      />
    );
    const table = screen.getByRole('table', { name: 'Tasks per week' });
    const headers = within(table).getAllByRole('columnheader').map((cell) => cell.textContent);
    expect(headers).toEqual(['Category', 'Completed', 'open']);
  });

  it('skips row values that are not finite numbers: no mark and an empty table cell', () => {
    const { container } = render(
      <Charts
        type="bar"
        title="Gaps"
        x="week"
        y="done"
        showTable
        data={[
          { week: 'W1', done: 4 },
          { week: 'W2', done: null },
          { week: 'W3', done: Number.NaN }
        ]}
      />
    );
    expect(container.querySelectorAll('.fkc-charts__bar')).toHaveLength(1);
    const cells = screen.getAllByRole('cell').map((cell) => cell.textContent);
    expect(cells).toEqual(['4', '', '']);
  });
});

describe('Charts — accessible image and series cues', () => {
  it('svg is a labelled group, aria-labelledby at the title and aria-describedby at the description', () => {
    render(<Charts type="bar" {...BASE} description="Completed tasks rose from 4 to 7 and settled at 5." />);
    const svg = screen.getByRole('group', { name: 'Tasks per week' });
    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(document.getElementById(svg.getAttribute('aria-labelledby')!)?.textContent).toBe('Tasks per week');
    expect(document.getElementById(svg.getAttribute('aria-describedby')!)?.textContent).toBe(
      'Completed tasks rose from 4 to 7 and settled at 5.'
    );
  });

  it('bars use the categorical series tokens as solid fills, in order', () => {
    const { container } = render(<Charts type="bar" {...BASE} y={['done', 'open']} />);
    const bars = [...container.querySelectorAll('.fkc-charts__bar')];
    expect(bars).toHaveLength(6);
    expect(new Set(bars.map((bar) => bar.getAttribute('data-fkc-series')))).toEqual(new Set(['1', '2']));
    expect(bars[0]!.getAttribute('fill')).toBe('var(--fkc-chart-1)');
    expect(bars[1]!.getAttribute('fill')).toBe('var(--fkc-chart-2)');
    expect(bars.every((bar) => /^var\(--fkc-chart-[1-8]\)$/.test(bar.getAttribute('fill') ?? ''))).toBe(true);
  });

  it('filled marks use patterns in normal rendering, not only forced colours', () => {
    const css = readFileSync(
      path.join(__dirname, '../../styles/src/components/charts.css'),
      'utf8'
    );
    // The normal-mode rule must exist before the forced-colours block.
    const normal = css.split('@media (forced-colors')[0]!;
    expect(normal).toMatch(/\.fkc-charts__bar[\s\S]*?fill:\s*var\(--fkc-charts-pattern/);

    const { container } = render(<Charts type="bar" {...BASE} y={['done', 'open']} />);
    const bars = [...container.querySelectorAll('.fkc-charts__bar')];
    expect(
      bars.every((bar) => (bar as HTMLElement).style.getPropertyValue('--fkc-charts-pattern').startsWith('url(#fkc-charts-pattern'))
    ).toBe(true);
  });

  it('legend swatches use the same per-series shape as the marks', () => {
    render(<Charts type="line" {...BASE} y={['done', 'open']} />);
    const shapes = [...document.querySelectorAll('.fkc-charts__swatch .fkc-charts__point-mark')].map(
      (mark) => mark.getAttribute('data-fkc-shape')
    );
    expect(shapes).toHaveLength(2);
    expect(new Set(shapes).size).toBe(2);
  });

  it('line series use different marker shapes, never colour alone', () => {
    const { container } = render(<Charts type="line" {...BASE} y={['done', 'open']} />);
    const shapes = [...container.querySelectorAll('.fkc-charts__point-mark')].map((mark) => mark.getAttribute('data-fkc-shape'));
    expect(new Set(shapes).size).toBe(2);
  });

  it('multi-series lines keep their markers visible; a single series may hide them', () => {
    const multi = render(<Charts type="line" {...BASE} y={['done', 'open']} />);
    expect(multi.container.querySelector('.fkc-charts__point--marker')).toBeNull();
    multi.unmount();

    const single = render(<Charts type="line" {...BASE} y={['done']} />);
    expect(single.container.querySelector('.fkc-charts__point--marker')).toBeTruthy();
  });

  it('every mark is an image with a label built from series, category and value', () => {
    render(<Charts type="bar" {...BASE} />);
    expect(screen.getByRole('img', { name: 'done, W2: 7' })).toBeTruthy();
  });
});

describe('Charts — data table alternative', () => {
  it('is visually hidden by default and visible with showTable', () => {
    const { container, rerender } = render(<Charts type="bar" {...BASE} />);
    expect(container.querySelector('.fkc-visually-hidden table')).not.toBeNull();
    rerender(<Charts type="bar" {...BASE} showTable />);
    expect(container.querySelector('.fkc-charts__table-wrap table')).not.toBeNull();
  });

  it('a pie draws the first series only and the table lists that same series', () => {
    render(<Charts type="pie" {...BASE} y={['done', 'open']} showTable />);
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Category', 'done']);
  });

  it('formatValue formats ticks, marks, legend and table', () => {
    render(<Charts type="bar" {...BASE} formatValue={(value) => `${value} t`} showTable />);
    expect(screen.getByRole('img', { name: 'done, W2: 7 t' })).toBeTruthy();
    expect(screen.getAllByText('7 t').length).toBeGreaterThan(0);
  });
});

describe('Charts — axes use Scale', () => {
  it('the value axis comes from nice ticks and always includes zero for bars', () => {
    const { container } = render(<Charts type="bar" title="t" x="k" y="v" data={[{ k: 'a', v: 52 }, { k: 'b', v: 87 }]} />);
    const ticks = [...container.querySelectorAll('.fkc-charts__axis text.fkc-charts__tick')].map((tick) => tick.textContent);
    expect(ticks.slice(0, 6)).toContain('0');
    expect(ticks).toContain('100');
  });

  it('axes.y.min, max and ticks widen and tune the axis', () => {
    const { container } = render(
      <Charts type="line" title="t" x="k" y="v" data={[{ k: 'a', v: 52 }, { k: 'b', v: 58 }]} axes={{ y: { min: 0, max: 200, ticks: 2 } }} />
    );
    const ticks = [...container.querySelectorAll('.fkc-charts__axis text.fkc-charts__tick')].map((tick) => tick.textContent);
    expect(ticks).toContain('200');
    expect(ticks).toContain('0');
  });

  it('negative values are drawn below the zero line and reported with their sign', () => {
    const { container } = render(
      <Charts type="bar" title="t" x="k" y="v" showTable data={[{ k: 'a', v: -5 }, { k: 'b', v: 10 }]} />
    );
    expect(screen.getByRole('img', { name: 'v, a: -5' })).toBeTruthy();
    const zero = container.querySelector('line.fkc-charts__zero');
    expect(zero).not.toBeNull();
    const bar = container.querySelector('.fkc-charts__bar[aria-label="v, a: -5"]')!;
    expect(bar.tagName.toLowerCase()).toBe('path');
    expect(bar.hasAttribute('data-fkc-negative')).toBe(true);
    const startY = Number(bar.getAttribute('d')!.split(' ')[2]);
    expect(startY).toBeGreaterThanOrEqual(Number(zero!.getAttribute('y1')) - 0.001);
  });

  it('a zero value draws a bar with zero height, not a one-pixel sliver', () => {
    const { container } = render(
      <Charts type="bar" title="t" x="k" y="v" data={[{ k: 'a', v: 0 }, { k: 'b', v: 5 }]} />
    );
    const bar = container.querySelector('.fkc-charts__bar[aria-label="v, a: 0"]');
    expect(bar).not.toBeNull();
    expect(Number(bar!.getAttribute('data-fkc-height'))).toBe(0);
  });

  it('bars are paths with two rounded corners at the end away from the baseline', () => {
    const { container } = render(
      <Charts type="bar" title="t" x="k" y="v" data={[{ k: 'a', v: 5 }, { k: 'b', v: -5 }]} />
    );
    const positive = container.querySelector<SVGPathElement>('.fkc-charts__bar[aria-label="v, a: 5"]')!;
    const negative = container.querySelector<SVGPathElement>('.fkc-charts__bar[aria-label="v, b: -5"]')!;
    expect(positive.tagName.toLowerCase()).toBe('path');
    expect(positive.getAttribute('d')).toMatch(/A 4 4 0 0 1/);
    expect(negative.hasAttribute('data-fkc-negative')).toBe(true);
    expect(negative.getAttribute('d')).toMatch(/A 4 4 0 0 1/);
  });

  it('measures the extent of 200k values without a spread (would overflow the stack)', () => {
    const values = Array.from({ length: 200_000 }, (_value, index) => index - 100_000);
    expect(() => extent(values)).not.toThrow();
    expect(extent(values)).toEqual([-100_000, 99_999]);
  });

  it('draws axis titles from axes.x.label and axes.y.label', () => {
    const { container } = render(<Charts type="line" {...BASE} axes={{ x: { label: 'Week' }, y: { label: 'Tasks' } }} />);
    const titles = [...container.querySelectorAll('.fkc-charts__axistitle')].map((node) => node.textContent);
    expect(titles).toEqual(['Week', 'Tasks']);
  });

  it('category labels of a line are centred when they fit inside the drawing', () => {
    const { container } = render(<Charts type="line" {...BASE} />);
    const labels = [...container.querySelectorAll('text.fkc-charts__tick')].filter((tick) => ['W1', 'W2', 'W3'].includes(tick.textContent ?? ''));
    expect(labels.map((label) => label.getAttribute('text-anchor'))).toEqual(['middle', 'middle', 'middle']);
  });

  it('svg uses a viewBox and width 100% and respects height', () => {
    render(<Charts type="bar" {...BASE} height={300} />);
    const svg = screen.getByRole('group', { name: 'Tasks per week' });
    expect(svg.getAttribute('viewBox')).toBe('0 0 640 300');
    expect(svg.getAttribute('width')).toBe('100%');
  });
});

describe('Charts — types', () => {
  it('area draws a filled path plus the line', () => {
    const { container } = render(<Charts type="area" {...BASE} />);
    expect(container.querySelector('.fkc-charts__area')).not.toBeNull();
    expect(container.querySelector('.fkc-charts__line')).not.toBeNull();
  });

  it('pie and donut render without a React key warning', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const type of ['pie', 'donut'] as const) {
      render(<Charts type={type} title="t" x="k" y="v" data={[{ k: 'a', v: 1 }, { k: 'b', v: 3 }]} />);
    }
    const keyWarnings = spy.mock.calls.filter((call) => String(call[0]).includes('unique "key"'));
    expect(keyWarnings).toEqual([]);
  });

  it('pie shows percentages in the legend', () => {
    render(<Charts type="pie" title="t" x="k" y="v" data={[{ k: 'a', v: 1 }, { k: 'b', v: 3 }]} />);
    expect(screen.getByText('25%')).toBeTruthy();
    expect(screen.getByText('75%')).toBeTruthy();
  });

  it('a pie ignores values below zero and a zero slice is not focusable', () => {
    const { container } = render(
      <Charts type="pie" title="t" x="k" y="v" data={[{ k: 'a', v: 5 }, { k: 'b', v: 0 }, { k: 'c', v: -3 }]} />
    );
    expect(container.querySelectorAll('.fkc-charts__slice')).toHaveLength(1);
  });

  it('a donut is a pie with a hole and the same legend', () => {
    const { container } = render(<Charts type="donut" title="t" x="k" y="v" data={[{ k: 'a', v: 1 }, { k: 'b', v: 3 }]} />);
    expect(container.querySelector('figure')?.getAttribute('data-fkc-type')).toBe('donut');
    expect(container.querySelectorAll('.fkc-charts__slice')).toHaveLength(2);
    expect(container.querySelector('.fkc-charts__hole')).not.toBeNull();
    expect(screen.getByText('75%')).toBeTruthy();
  });

  it('a scatter draws one marker per row, scales x with nice ticks and keeps the series shape', () => {
    const { container } = render(
      <Charts
        type="scatter"
        title="Height and weight"
        x="height"
        y={['weight', 'age']}
        data={[
          { height: 150, weight: 50, age: 20 },
          { height: 170, weight: 70, age: 40 },
          { height: 190, weight: 90, age: 60 }
        ]}
      />
    );
    expect(container.querySelectorAll('.fkc-charts__point')).toHaveLength(6);
    const shapes = new Set([...container.querySelectorAll('.fkc-charts__point-mark')].map((mark) => mark.getAttribute('data-fkc-shape')));
    expect(shapes.size).toBe(2);
    expect(container.querySelectorAll('text.fkc-charts__tick[data-fkc-axis="x"]').length).toBeGreaterThan(1);
    expect(screen.getByRole('img', { name: 'weight, 170: 70' })).toBeTruthy();
  });

  it('a combo draws bars and lines on the same axes, bars for the first series by default', () => {
    const { container } = render(<Charts type="combo" {...BASE} y={['done', 'open']} />);
    expect(container.querySelectorAll('.fkc-charts__bar')).toHaveLength(3);
    expect(container.querySelectorAll('.fkc-charts__line')).toHaveLength(1);
  });

  it('a combo honours series[].type', () => {
    const { container } = render(
      <Charts type="combo" {...BASE} y={['done', 'open']} series={[{ key: 'done', type: 'line' }, { key: 'open', type: 'bar' }]} />
    );
    expect(container.querySelectorAll('.fkc-charts__bar')).toHaveLength(3);
    expect(container.querySelectorAll('.fkc-charts__line')).toHaveLength(1);
    expect(container.querySelector('.fkc-charts__bar')?.getAttribute('data-fkc-series')).toBe('2');
  });
});

describe('Charts — donut and stacked series', () => {
  const SLICES = [
    { k: 'A', v: 10 },
    { k: 'B', v: 20 },
    { k: 'C', v: 30 },
    { k: 'D', v: 40 }
  ];

  it('a donut draws one arc per positive row and labels the hole with the total', () => {
    const { container } = render(<Charts type="donut" title="Share" x="k" y="v" data={SLICES} />);
    expect(container.querySelectorAll('.fkc-charts__slice')).toHaveLength(4);
    expect(container.querySelector('.fkc-charts__center-value')?.textContent).toBe('100');
    expect(container.querySelector('.fkc-charts__center-label')?.textContent).toBe('Total');
  });

  it('hovering a donut arc pops it out, dims the others and swaps the centre label', () => {
    const { container } = render(<Charts type="donut" title="Share" x="k" y="v" data={SLICES} />);
    const slices = [...container.querySelectorAll<SVGPathElement>('.fkc-charts__slice')];
    fireEvent.mouseOver(slices[1]!);
    expect(slices[1]!.getAttribute('data-fkc-active')).toBe('');
    expect(slices[1]!.getAttribute('data-fkc-dim')).toBeNull();
    expect(slices[1]!.style.transform).toContain('translate');
    expect(slices.filter((_slice, index) => index !== 1).every((slice) => slice.getAttribute('data-fkc-dim') === 'slice')).toBe(true);
    expect(container.querySelector('.fkc-charts__center-value')?.textContent).toBe('20');
    expect(container.querySelector('.fkc-charts__center-label')?.textContent).toBe('B');
    fireEvent.mouseLeave(slices[1]!);
    expect(container.querySelector('.fkc-charts__center-value')?.textContent).toBe('100');
  });

  it('stacked bars keep every segment on top of the previous one and their tops equal the running sum', () => {
    const { container } = render(
      <Charts
        stacked
        type="bar"
        title="Stacked"
        x="k"
        y={['a', 'b']}
        height={300}
        axes={{ y: { min: 0, max: 10, ticks: 5 } }}
        data={[{ k: 'one', a: 2, b: 3 }]}
      />
    );
    const figure = container.querySelector('figure')!;
    expect(figure.hasAttribute('data-fkc-stacked')).toBe(true);
    const bars = [...container.querySelectorAll<SVGPathElement>('.fkc-charts__bar')];
    expect(bars).toHaveLength(2);
    expect(bars.map((bar) => Number(bar.getAttribute('data-fkc-stack')))).toEqual([2, 5]);
    // Stacked segments are square, so the path starts exactly at the top edge.
    const topOf = (bar: SVGPathElement) => Number(bar.getAttribute('d')!.split(' ')[2]);
    // The plot is 300px high with a 16px top and 32px bottom margin; the axis spans 0–10.
    expect(topOf(bars[0]!)).toBeCloseTo(217.6, 1);
    expect(topOf(bars[1]!)).toBeCloseTo(142, 1);
    expect(Number(bars[0]!.getAttribute('data-fkc-height')) + Number(bars[1]!.getAttribute('data-fkc-height'))).toBeCloseTo(126, 1);
  });

  it('the stacked tooltip lists each series and the total', () => {
    render(
      <Charts
        stacked
        type="bar"
        title="Stacked"
        x="k"
        y={['a', 'b']}
        data={[{ k: 'one', a: 2, b: 3 }]}
      />
    );
    const status = screen.getByRole('status');
    fireEvent.mouseOver(screen.getByRole('img', { name: 'a, one: 2' }));
    expect(within(status).getByText('a')).toBeTruthy();
    expect(within(status).getByText('b')).toBeTruthy();
    expect(within(status).getByText('Total')).toBeTruthy();
    expect(within(status).getByText('5')).toBeTruthy();
  });
});

describe('Charts — tooltip and keyboard', () => {
  it('hovering or focusing a mark shows one tooltip with the category and every series value', () => {
    render(<Charts type="bar" {...BASE} y={['done', 'open']} />);
    const status = screen.getByRole('status');
    const mark = screen.getByRole('img', { name: 'done, W2: 7' });
    fireEvent.mouseOver(mark);
    expect(status.querySelector('.fkc-charts__tooltip-title')?.textContent).toBe('W2');
    expect(within(status).getByText('done')).toBeTruthy();
    expect(within(status).getByText('7')).toBeTruthy();
    expect(within(status).getByText('open')).toBeTruthy();
    expect(status.querySelectorAll('.fkc-charts__tooltip-swatch')).toHaveLength(2);
    fireEvent.mouseLeave(mark);
    expect(status.getAttribute('data-fkc-visible')).toBeNull();
    fireEvent.focus(mark);
    expect(status.getAttribute('data-fkc-visible')).toBe('');
    expect(status.querySelector('.fkc-charts__tooltip-title')?.textContent).toBe('W2');
  });

  it('a pointer leave does not clear a keyboard-focused tooltip', () => {
    render(<Charts type="bar" {...BASE} />);
    const status = screen.getByRole('status');
    const mark = screen.getByRole('img', { name: 'done, W2: 7' });
    fireEvent.focus(mark);
    fireEvent.mouseOver(mark);
    fireEvent.mouseLeave(mark);
    expect(status.getAttribute('data-fkc-visible')).toBe('');
    expect(status.querySelector('.fkc-charts__tooltip-title')?.textContent).toBe('W2');
    fireEvent.blur(mark);
    expect(status.getAttribute('data-fkc-visible')).toBeNull();
  });

  it('hovering anywhere over the plot snaps to the nearest category', () => {
    const { container } = render(<Charts type="line" {...BASE} />);
    const status = screen.getByRole('status');
    fireEvent.mouseMove(container.querySelector('.fkc-charts__plot')!, { clientX: 630 });
    expect(status.getAttribute('data-fkc-visible')).toBe('');
    expect(container.querySelector('.fkc-charts__crosshair')).not.toBeNull();
  });

  it('follows the pointer at 14px from it, in both axes, and moves with each pointer event', async () => {
    const { container } = render(<Charts type="bar" {...BASE} y={['done', 'open']} />);
    const plot = container.querySelector('.fkc-charts__plot')!;
    const status = screen.getByRole('status');
    fireEvent.pointerMove(plot, { clientX: 200, clientY: 100 });
    // Pointer moves are coalesced to one frame.
    await waitFor(() => expect(status.style.left).toBe('214px'));
    expect(status.style.top).toBe('114px');
    fireEvent.mouseMove(plot, { clientX: 120, clientY: 80 });
    await waitFor(() => expect(status.style.left).toBe('134px'));
    expect(status.style.top).toBe('94px');
    expect(within(status).getByText('Total')).toBeTruthy();
  });

  it('flips to the other side of the pointer near the plot edges', () => {
    const { container } = render(<Charts type="bar" {...BASE} />);
    const plot = container.querySelector('.fkc-charts__plot')!;
    const status = screen.getByRole('status');
    fireEvent.pointerMove(plot, { clientX: 630, clientY: 100 });
    expect(Number.parseFloat(status.style.left)).toBeLessThan(630);
    expect(status.getAttribute('data-fkc-visible')).toBe('');
  });

  it('pins the tooltip on a touch tap and dismisses it with a press outside the plot', () => {
    const { container } = render(<Charts type="bar" {...BASE} />);
    const plot = container.querySelector('.fkc-charts__plot')!;
    const status = screen.getByRole('status');
    fireEvent.pointerDown(plot, { clientX: 300, clientY: 120, pointerType: 'touch' });
    expect(status.getAttribute('data-fkc-visible')).toBe('');
    fireEvent.pointerDown(document.body);
    expect(status.getAttribute('data-fkc-visible')).toBeNull();
  });

  it('is a single tab stop and arrows, Home and End move between marks', () => {
    render(<Charts type="bar" {...BASE} />);
    const marks = screen.getAllByRole('img');
    expect(marks.filter((mark) => mark.getAttribute('tabindex') === '0')).toHaveLength(1);
    marks[0]!.focus();
    fireEvent.keyDown(marks[0]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(marks[1]);
    fireEvent.keyDown(marks[1]!, { key: 'End' });
    expect(document.activeElement).toBe(marks[2]);
    fireEvent.keyDown(marks[2]!, { key: 'Home' });
    expect(document.activeElement).toBe(marks[0]);
  });

  it('clears the tooltip when the data changes', () => {
    const { rerender } = render(<Charts type="bar" {...BASE} />);
    fireEvent.mouseOver(screen.getByRole('img', { name: 'done, W2: 7' }));
    expect(screen.getByRole('status').getAttribute('data-fkc-visible')).toBe('');
    rerender(<Charts type="bar" {...BASE} data={[{ week: 'W1', done: 1, open: 1 }]} />);
    expect(screen.getByRole('status').getAttribute('data-fkc-visible')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('');
  });
});

describe('Charts — legend and curve', () => {
  it('legend items are buttons whose aria-pressed hides and shows a series, keeping one visible', () => {
    const { container } = render(<Charts type="line" {...BASE} y={['done', 'open']} />);
    const done = screen.getByRole('button', { name: 'done' });
    const open = screen.getByRole('button', { name: 'open' });
    expect(done.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(done);
    expect(done.getAttribute('aria-pressed')).toBe('false');
    expect(done.getAttribute('data-fkc-hidden')).toBe('');
    expect(container.querySelectorAll('.fkc-charts__line')).toHaveLength(1);
    // The axis is rescaled to the visible series (done reaches 7; open only reaches 6).
    const highestTick = () =>
      Math.max(...[...container.querySelectorAll('text.fkc-charts__tick[data-fkc-axis="y"]')].map((tick) => Number(tick.textContent)));
    expect(highestTick()).toBeLessThanOrEqual(6);
    fireEvent.click(done);
    expect(done.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(open);
    expect(open.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(done);
    // The last visible series cannot be hidden.
    expect(done.getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelectorAll('.fkc-charts__line')).toHaveLength(1);
  });

  it('hovering a legend pill highlights its series and dims the others to 25%', () => {
    const { container } = render(<Charts type="line" {...BASE} y={['done', 'open']} />);
    const done = screen.getByRole('button', { name: 'done' });
    const groups = [...container.querySelectorAll('.fkc-charts__series')];
    const openGroup = groups.find((group) => group.getAttribute('data-fkc-series') === '2')!;
    fireEvent.mouseEnter(done);
    expect(groups.find((group) => group.getAttribute('data-fkc-series') === '1')!.getAttribute('data-fkc-active')).toBe('');
    expect(openGroup.getAttribute('data-fkc-dim')).toBe('legend');
    fireEvent.mouseLeave(done);
    expect(openGroup.hasAttribute('data-fkc-dim')).toBe(false);
  });

  it('animates a data update with requestAnimationFrame when motion is allowed', () => {
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
    const { rerender } = render(<Charts type="bar" {...BASE} />);
    raf.mockClear();
    rerender(<Charts type="bar" {...BASE} data={[{ week: 'W1', done: 6, open: 1 }, { week: 'W2', done: 3, open: 2 }, { week: 'W3', done: 8, open: 3 }]} />);
    expect(raf).toHaveBeenCalled();
  });

  it('reduced motion skips the update animation and keeps the entry animation in the stylesheet', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn()
      }))
    );
    const { rerender } = render(<Charts type="bar" {...BASE} />);
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    rerender(<Charts type="bar" {...BASE} data={[{ week: 'W1', done: 5, open: 1 }, { week: 'W2', done: 9, open: 2 }, { week: 'W3', done: 4, open: 3 }]} />);
    expect(raf).not.toHaveBeenCalled();
    const css = readFileSync(path.join(__dirname, '..', '..', '..', 'packages/styles/src/components/charts.css'), 'utf8');
    expect(css).toMatch(/fkc-charts-grow 400ms/);
  });

  it('line defaults to a smooth monotone curve and curve="linear" draws straight segments', () => {
    const { container, rerender } = render(<Charts type="line" {...BASE} />);
    expect(container.querySelector('.fkc-charts__line')?.getAttribute('d')).toContain('C');
    rerender(<Charts type="line" {...BASE} curve="linear" />);
    expect(container.querySelector('.fkc-charts__line')?.getAttribute('d')).not.toContain('C');
  });

  it('hides point markers except at the last point (shown on the active x)', () => {
    const { container } = render(<Charts type="line" {...BASE} />);
    expect(container.querySelectorAll('.fkc-charts__point--last')).toHaveLength(1);
    fireEvent.mouseOver(screen.getByRole('img', { name: 'done, W1: 4' }));
    expect(container.querySelector('.fkc-charts__point[data-fkc-active]')).not.toBeNull();
  });
});

describe('Charts — sampling with lttb (maxPoints)', () => {
  const many = Array.from({ length: 1000 }, (_, index) => ({ t: `T${index}`, v: Math.sin(index / 20) * 10 }));

  it('reduces a long line, flags it and tells the reader', () => {
    const { container } = render(<Charts type="line" title="Long" x="t" y="v" data={many} maxPoints={50} showTable />);
    expect(container.querySelectorAll('.fkc-charts__point')).toHaveLength(50);
    expect(container.querySelector('figure')?.hasAttribute('data-fkc-sampled')).toBe(true);
    expect(screen.getByText('Showing 50 of 1000 points')).toBeTruthy();
    expect(screen.getAllByRole('row')).toHaveLength(51);
  });

  it('never reduces bars, and a chart under the limit is not flagged', () => {
    const { container, rerender } = render(<Charts type="bar" title="Long" x="t" y="v" data={many.slice(0, 80)} maxPoints={50} />);
    expect(container.querySelectorAll('.fkc-charts__bar')).toHaveLength(80);
    expect(container.querySelector('figure')?.hasAttribute('data-fkc-sampled')).toBe(false);
    rerender(<Charts type="line" title="Long" x="t" y="v" data={many.slice(0, 40)} maxPoints={50} />);
    expect(container.querySelector('figure')?.hasAttribute('data-fkc-sampled')).toBe(false);
  });
});

describe('Charts — states', () => {
  it('empty data renders the empty text instead of an svg', () => {
    const { container } = render(<Charts type="bar" {...BASE} data={[]} />);
    expect(screen.getByText('No data')).toBeTruthy();
    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelector('figure')?.hasAttribute('data-fkc-empty')).toBe(true);
  });

  it('a pie with no positive value is empty', () => {
    render(<Charts type="pie" title="t" x="k" y="v" data={[{ k: 'a', v: 0 }]} />);
    expect(screen.getByText('No data')).toBeTruthy();
  });

  it('loading shows the text with aria-busy instead of the svg', () => {
    const { container } = render(<Charts type="bar" {...BASE} states={{ loading: true }} />);
    expect(screen.getByText('Loading chart')).toBeTruthy();
    expect(container.querySelector('figure')?.getAttribute('aria-busy')).toBe('true');
    expect(container.querySelector('svg')).toBeNull();
  });

  it('error shows an alert with the message, true shows the default text, and error wins over loading', () => {
    const { rerender } = render(<Charts type="bar" {...BASE} states={{ error: 'Server unavailable', loading: true }} />);
    expect(screen.getByRole('alert').textContent).toBe('Server unavailable');
    rerender(<Charts type="bar" {...BASE} states={{ error: true }} />);
    expect(screen.getByRole('alert').textContent).toBe('The chart could not be loaded');
  });

  it('error wins over empty data', () => {
    render(<Charts type="bar" {...BASE} data={[]} states={{ error: true }} />);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.queryByText('No data')).toBeNull();
  });
});

describe('Charts — export', () => {
  const stubDownload = () => {
    const clicked: Array<{ download: string; href: string }> = [];
    const blobs: Blob[] = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      blobs.push(blob as Blob);
      return 'blob:fkc';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push({ download: this.download, href: this.href });
    });
    return { clicked, blobs };
  };

  it('renders no toolbar by default', () => {
    render(<Charts type="bar" {...BASE} />);
    expect(screen.queryByRole('group', { name: 'Export' })).toBeNull();
  });

  it('export={true} opens one icon menu with CSV and SVG, and a list limits the formats', () => {
    const exporter = { exportable: ChartsExporter };
    const { rerender } = render(<Charts type="bar" {...BASE} export {...exporter} />);
    const bar = screen.getByRole('group', { name: 'Export' });
    const trigger = within(bar).getByRole('button', { name: 'Export' });
    expect(trigger.querySelector('svg')).not.toBeNull();
    fireEvent.click(trigger);
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Export CSV', 'Export SVG']);
    fireEvent.click(trigger);
    rerender(<Charts type="bar" {...BASE} export={['csv']} {...exporter} />);
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Export CSV']);
  });

  it('CSV holds every row with a header of series labels, escapes cells and neutralises formulas', async () => {
    const { blobs, clicked } = stubDownload();
    render(
      <Charts
        type="line"
        title="Report"
        x="name"
        y="value"
        series={[{ key: 'value', label: 'Total, EUR' }]}
        data={[
          { name: 'say "hi"', value: 1 },
          { name: '=SUM(A1)', value: 2 },
          { name: 'two\nlines', value: 3 }
        ]}
        export={['csv']}
        exportable={ChartsExporter}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Export CSV' }));
    expect(clicked[0]!.download).toBe('report.csv');
    const text = await blobs[0]!.text();
    expect(text.split('\r\n')).toEqual(['name,"Total, EUR"', '"say ""hi""",1', "'=SUM(A1),2", '"two\nlines",3', '']);
  });

  it('SVG export downloads the drawn svg', async () => {
    const { blobs, clicked } = stubDownload();
    render(<Charts type="bar" {...BASE} export={['svg']} exportable={ChartsExporter} />);
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Export SVG' }));
    expect(clicked[0]!.download).toBe('tasks-per-week.svg');
    const text = await blobs[0]!.text();
    expect(text).toContain('<svg');
    expect(text).toContain('xmlns="http://www.w3.org/2000/svg"');
  });

  it('the SVG file carries the background the chart was drawn on', async () => {
    const { blobs } = stubDownload();
    render(
      <div style={{ backgroundColor: 'rgb(16, 32, 48)' }}>
        <Charts type="bar" {...BASE} export={['svg']} exportable={ChartsExporter} />
      </div>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Export SVG' }));
    const text = await blobs[0]!.text();
    expect(text).toMatch(/<rect[^>]*style="fill:rgb\(16, 32, 48\)"/);
  });

  it('the toolbar is not shown in the loading, error and empty states', () => {
    const exporter = { exportable: ChartsExporter };
    const { rerender } = render(<Charts type="bar" {...BASE} export states={{ loading: true }} {...exporter} />);
    expect(screen.queryByRole('group', { name: 'Export' })).toBeNull();
    rerender(<Charts type="bar" {...BASE} export states={{ error: true }} {...exporter} />);
    expect(screen.queryByRole('group', { name: 'Export' })).toBeNull();
    rerender(<Charts type="bar" {...BASE} export data={[]} {...exporter} />);
    expect(screen.queryByRole('group', { name: 'Export' })).toBeNull();
  });
});

describe('Charts — compact mode (Sparkline)', () => {
  const rows = [
    { i: 0, v: 3 },
    { i: 1, v: 9 },
    { i: 2, v: 1 },
    { i: 3, v: 5 }
  ];
  const compact = { compact: true, type: 'line' as const, data: rows, x: 'i', y: 'v', title: 'Visits' };

  it('renders a labelled image with the sparkline name and no axes or legend', () => {
    const { container } = render(<Charts {...compact} />);
    expect(
      screen.getByRole('img', { name: 'Visits: 4 values, from 3 to 5, lowest 1, highest 9' })
    ).toBeTruthy();
    expect(container.querySelector('.fkc-sparkline__line')).not.toBeNull();
    expect(container.querySelector('.fkc-sparkline__end')).not.toBeNull();
    expect(container.querySelector('.fkc-charts__axis')).toBeNull();
    expect(container.querySelector('.fkc-charts__legend')).toBeNull();
  });

  it('area adds a filled path and bar draws a rect per value above a zero line', () => {
    const { container, rerender } = render(<Charts {...compact} type="area" />);
    expect(container.querySelector('.fkc-sparkline__area')).not.toBeNull();
    rerender(<Charts {...compact} type="bar" />);
    expect(container.querySelectorAll('.fkc-sparkline__bar')).toHaveLength(4);
    expect(container.querySelector('.fkc-sparkline__zero')).not.toBeNull();
  });

  it('ignores non-finite values and renders the empty text instead of an svg', () => {
    const { container } = render(
      <Charts
        {...compact}
        data={[{ i: 0, v: Number.NaN }, { i: 1, v: Number.POSITIVE_INFINITY }]}
      />
    );
    expect(screen.getByText('No data').tagName.toLowerCase()).toBe('span');
    expect(container.querySelector('svg')).toBeNull();
  });

  it('formats the accessible name and still names the full series when points are reduced', () => {
    const many = Array.from({ length: 500 }, (_row, index) => ({ i: index, v: index === 250 ? 100 : 1 }));
    const { container } = render(
      <Charts
        {...compact}
        data={many}
        maxPoints={20}
        formatValue={(value) => `${value} €`}
      />
    );
    const drawn = (container.querySelector('.fkc-sparkline__line')!.getAttribute('d') ?? '').match(/[ML] /g) ?? [];
    expect(drawn).toHaveLength(20);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Visits: 500 values, from 1 € to 1 €, lowest 1 €, highest 100 €'
    );
  });

  it('sizes through custom properties, honouring width and the shared height prop', () => {
    const { container } = render(<Charts {...compact} width={200} height={50} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('viewBox')).toBe('0 0 200 50');
    expect((svg as unknown as HTMLElement).style.getPropertyValue('--fkc-sparkline-width')).toBe('200px');
    expect((svg as unknown as HTMLElement).style.getPropertyValue('--fkc-sparkline-height')).toBe('50px');
  });
});

describe('Charts — contract and styles', () => {
  const root = path.join(__dirname, '..', '..', '..');
  const css = readFileSync(path.join(root, 'packages/styles/src/components/charts.css'), 'utf8');

  it('fills the card so the ResizeObserver can drive the viewBox width', () => {
    expect(css).toMatch(/\.fkc-charts\s*\{[\s\S]*?inline-size:\s*100%/);
  });

  it('grows bars, draws lines and switches the entry animation off under reduced motion', () => {
    expect(css).toMatch(/\.fkc-charts__bar\s*\{[\s\S]*?fkc-charts-grow 400ms/);
    expect(css).toMatch(/\.fkc-charts__line\s*\{[\s\S]*?fkc-charts-draw 400ms/);
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*animation: none/);
  });

  it('paints the pattern detail with system colours under forced colors', () => {
    expect(css).toMatch(/forced-colors: active[\s\S]*CanvasText[\s\S]*Canvas/);
  });

  it('uses no literal colours', () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });

  it('the contract names the real texts and parts', () => {
    const contract = JSON.parse(readFileSync(path.join(__dirname, '..', 'src', 'Charts', 'component.json'), 'utf8')) as { texts: string[]; parts: string[]; variants: string[] };
    for (const key of ['charts.loading', 'charts.error', 'charts.export', 'charts.exportCsv', 'charts.exportSvg', 'charts.sampled']) {
      expect(contract.texts).toContain(key);
    }
    expect(contract.variants).toEqual(['bar', 'line', 'area', 'pie', 'donut', 'scatter', 'combo']);
    for (const part of ['toolbar', 'axistitle', 'zero', 'hole']) expect(contract.parts).toContain(part);
  });
});

describe('Charts — CH5 geometry fixes', () => {
  const STACK = {
    stacked: true,
    type: 'bar' as const,
    title: 'Stacked',
    x: 'k',
    y: ['a', 'b', 'c'],
    height: 300,
    axes: { y: { min: 0, max: 10, ticks: 5 } },
    data: [{ k: 'one', a: 2, b: 3, c: 1 }],
    legend: false
  };
  const WEEKS = Array.from({ length: 8 }, (_, index) => ({ week: `W${index + 1}`, users: 16 + index }));
  const pathTop = (bar: SVGPathElement) => Number(bar.getAttribute('d')!.match(/^M\s+[\d.-]+\s+([\d.-]+)/)![1]);
  const bottomOf = (bar: SVGPathElement) => pathTop(bar) + Number(bar.getAttribute('data-fkc-height'));

  it('stacked segments are contiguous from the zero baseline and only the outer one is rounded', () => {
    const { container } = render(<Charts {...STACK} />);
    const bars = [...container.querySelectorAll<SVGPathElement>('.fkc-charts__bar')];
    expect(bars).toHaveLength(3);
    const baseline = Number(container.querySelector('line.fkc-charts__axis')!.getAttribute('y1'));
    expect(bottomOf(bars[0]!)).toBeCloseTo(baseline, 3);
    expect(bottomOf(bars[1]!)).toBeCloseTo(pathTop(bars[0]!), 3);
    expect(bottomOf(bars[2]!)).toBeCloseTo(pathTop(bars[1]!), 3);
    expect(bars.map((bar) => Number(bar.getAttribute('data-fkc-stack')))).toEqual([2, 5, 6]);
    expect(bars[0]!.getAttribute('d')).not.toMatch(/A /);
    expect(bars[1]!.getAttribute('d')).not.toMatch(/A /);
    expect(bars[2]!.getAttribute('d')).toMatch(/A 4 4 0 0 1/);
  });

  it('stacks negative segments below the zero baseline with the same continuity', () => {
    const { container } = render(
      <Charts
        stacked
        type="bar"
        title="Stacked"
        x="k"
        y={['a', 'b']}
        height={300}
        axes={{ y: { min: -10, max: 0, ticks: 5 } }}
        data={[{ k: 'one', a: -2, b: -3 }]}
        legend={false}
      />
    );
    const bars = [...container.querySelectorAll<SVGPathElement>('.fkc-charts__bar')];
    expect(bars).toHaveLength(2);
    const zero = Number(container.querySelector('line.fkc-charts__zero')!.getAttribute('y1'));
    expect(pathTop(bars[0]!)).toBeCloseTo(zero, 3);
    expect(pathTop(bars[1]!)).toBeCloseTo(bottomOf(bars[0]!), 3);
    expect(bars.map((bar) => Number(bar.getAttribute('data-fkc-stack')))).toEqual([-2, -5]);
    expect(bars[0]!.getAttribute('d')).not.toMatch(/A /);
    expect(bars[1]!.getAttribute('d')).toMatch(/A 4 4 0 0 1/);
  });

  it('only opens a gap between segments when --fkc-chart-stack-gap is set', () => {
    const plain = render(<Charts {...STACK} />);
    const plainBars = [...plain.container.querySelectorAll<SVGPathElement>('.fkc-charts__bar')];
    const plainTop = pathTop(plainBars[2]!);
    plain.unmount();
    const { container } = render(<Charts {...STACK} style={{ '--fkc-chart-stack-gap': '2px' } as CSSProperties} />);
    const bars = [...container.querySelectorAll<SVGPathElement>('.fkc-charts__bar')];
    expect(pathTop(bars[2]!)).toBeCloseTo(plainTop, 3);
    expect(pathTop(bars[0]!) - bottomOf(bars[1]!)).toBeCloseTo(2, 2);
    expect(pathTop(bars[1]!) - bottomOf(bars[2]!)).toBeCloseTo(2, 2);
  });

  it('draws exactly one point per data row, on the line vertices', () => {
    const { container } = render(<Charts type="line" title="Users" x="week" y="users" curve="linear" data={WEEKS} legend={false} />);
    const points = [...container.querySelectorAll('.fkc-charts__point')];
    expect(points).toHaveLength(WEEKS.length);
    const path = container.querySelector('.fkc-charts__line')!.getAttribute('d')!;
    const vertices = [...path.matchAll(/[ML] ([\d.-]+) ([\d.-]+)/g)].map((match) => [Number(match[1]), Number(match[2])]);
    expect(vertices).toHaveLength(WEEKS.length);
    points.forEach((point, index) => {
      const hit = point.querySelector('.fkc-charts__hit')!;
      expect(Number(hit.getAttribute('cx'))).toBeCloseTo(vertices[index]![0]!, 3);
      expect(Number(hit.getAttribute('cy'))).toBeCloseTo(vertices[index]![1]!, 3);
    });
  });

  it('thins overlapping x labels at a narrow measured width, keeping the first and last', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 180, height: 220, left: 0, top: 0, right: 180, bottom: 220, x: 0, y: 0, toJSON: () => ({})
    } as DOMRect);
    const { container } = render(<Charts type="line" title="Users" x="week" y="users" data={WEEKS} legend={false} />);
    const ticks = [...container.querySelectorAll<SVGTextElement>('text.fkc-charts__tick[data-fkc-axis="x"]')];
    const labels = ticks.map((tick) => tick.textContent);
    expect(labels[0]).toBe('W1');
    expect(labels[labels.length - 1]).toBe('W8');
    expect(labels.length).toBeLessThan(WEEKS.length);
    // Checked with the same estimate the chart uses: no two drawn labels touch.
    const extents = ticks.map((tick) => {
      const x = Number(tick.getAttribute('x'));
      const width = (tick.textContent ?? '').length * 6 + 4;
      const anchor = tick.getAttribute('text-anchor');
      return anchor === 'start' ? [x, x + width] : anchor === 'end' ? [x - width, x] : [x - width / 2, x + width / 2];
    });
    for (let index = 1; index < extents.length; index += 1) {
      expect(extents[index - 1]![1]).toBeLessThanOrEqual(extents[index]![0]!);
    }
  });

  it('rotates labels by -40deg when even the first and last cannot fit', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 120, height: 220, left: 0, top: 0, right: 120, bottom: 220, x: 0, y: 0, toJSON: () => ({})
    } as DOMRect);
    const long = WEEKS.map((row) => ({ ...row, week: `Category ${row.week}` }));
    const { container } = render(<Charts type="line" title="Users" x="week" y="users" data={long} legend={false} />);
    const ticks = [...container.querySelectorAll<SVGTextElement>('text.fkc-charts__tick[data-fkc-axis="x"]')];
    expect(ticks.map((tick) => tick.textContent)).toEqual(['Category W1', 'Category W8']);
    expect(ticks.every((tick) => tick.hasAttribute('data-fkc-rotated'))).toBe(true);
    expect(ticks.every((tick) => (tick.getAttribute('transform') ?? '').includes('rotate(-40 '))).toBe(true);
  });
});

describe('Charts — CH6 hover', () => {
  const TRAFFIC = [
    { source: 'Direct', visits: 4200 },
    { source: 'Search', visits: 3100 },
    { source: 'Social', visits: 1850 },
    { source: 'Referral', visits: 900 }
  ];

  it('donut hover updates the whole centre and dims the other slices, with a static hit target', () => {
    const { container } = render(<Charts type="donut" title="Traffic sources" x="source" y="visits" data={TRAFFIC} />);
    const center = container.querySelector('.fkc-charts__center')!;
    const slices = [...container.querySelectorAll<SVGPathElement>('.fkc-charts__slice')];
    const hits = [...container.querySelectorAll<SVGPathElement>('.fkc-charts__hit-area')];
    expect(slices).toHaveLength(4);
    expect(hits).toHaveLength(4);
    // The target is the un-popped wedge, so the outward translation cannot move it.
    expect(hits[1]!.getAttribute('d')).not.toBe(slices[1]!.getAttribute('d'));

    fireEvent.mouseOver(hits[1]!);
    expect(slices[1]!.getAttribute('data-fkc-active')).toBe('');
    expect(slices[1]!.style.transform).toContain('translate');
    expect(slices.filter((_slice, index) => index !== 1).every((slice) => slice.getAttribute('data-fkc-dim') === 'slice')).toBe(true);
    expect(center.querySelector('.fkc-charts__center-value')?.textContent).toBe('3100');
    expect(center.querySelector('.fkc-charts__center-label')?.textContent).toBe('Search');
    expect(center.querySelector('.fkc-charts__center-percent')?.textContent).toBe('31%');

    // Moving straight into the neighbour keeps the highlight: no empty frame between slices.
    fireEvent.mouseLeave(hits[1]!, { relatedTarget: hits[2] });
    expect(center.querySelector('.fkc-charts__center-value')?.textContent).toBe('3100');
    fireEvent.mouseOver(hits[2]!);
    expect(center.querySelector('.fkc-charts__center-value')?.textContent).toBe('1850');
    expect(center.querySelector('.fkc-charts__center-percent')?.textContent).toBe('18%');

    fireEvent.mouseLeave(hits[2]!);
    expect(center.querySelector('.fkc-charts__center-value')?.textContent).toBe('10050');
    expect(center.querySelector('.fkc-charts__center-label')?.textContent).toBe('Total');
    expect(center.querySelector('.fkc-charts__center-percent')).toBeNull();
  });

  for (const type of ['bar', 'line', 'area', 'combo'] as const) {
    it(`${type} uses one index tooltip with a guide, every series and dimmed neighbours`, () => {
      const { container } = render(
        <Charts type={type} {...BASE} y={['done', 'open']} series={[{ key: 'done' }, { key: 'open' }]} legend={false} />
      );
      const status = screen.getByRole('status');
      // One hit area per category, not one per mark (there are two series).
      expect(container.querySelectorAll('.fkc-charts__hit-area')).toHaveLength(ROWS.length);

      fireEvent.mouseOver(screen.getByRole('img', { name: 'done, W2: 7' }));
      expect(status.querySelector('.fkc-charts__tooltip-title')?.textContent).toBe('W2');
      expect([...status.querySelectorAll('.fkc-charts__tooltip-row')].map((row) => row.querySelector('.fkc-charts__tooltip-name')?.textContent)).toEqual(['done', 'open']);
      expect([...status.querySelectorAll('.fkc-charts__tooltip-row')].map((row) => row.querySelector('.fkc-charts__tooltip-value')?.textContent)).toEqual(['7', '3']);
      expect(status.querySelectorAll('.fkc-charts__tooltip-swatch')).toHaveLength(2);
      expect(within(status).getByText('Total')).toBeTruthy();
      expect(container.querySelector('.fkc-charts__crosshair')).not.toBeNull();
      expect(container.querySelector<SVGLineElement>('.fkc-charts__crosshair')?.getAttribute('x1')).toBe(
        container.querySelector<SVGLineElement>('.fkc-charts__crosshair')?.getAttribute('x2')
      );

      // Keyboard focus on a single point shows the same index tooltip.
      fireEvent.mouseLeave(screen.getByRole('img', { name: 'done, W2: 7' }));
      const point = screen.getByRole('img', { name: 'open, W3: 6' });
      fireEvent.focus(point);
      expect(status.getAttribute('data-fkc-visible')).toBe('');
      expect(status.querySelector('.fkc-charts__tooltip-title')?.textContent).toBe('W3');
      expect(status.querySelectorAll('.fkc-charts__tooltip-row')).toHaveLength(2);
      const dimmed = [...container.querySelectorAll('.fkc-charts__bar[data-fkc-dim="category"], .fkc-charts__point[data-fkc-dim="category"]')];
      expect(dimmed.length).toBeGreaterThan(0);
      expect(dimmed.every((node) => !node.hasAttribute('data-fkc-active'))).toBe(true);
    });
  }

  it('moving between categories keeps a single tooltip instead of tearing it down', () => {
    const { container } = render(<Charts type="bar" {...BASE} y={['done', 'open']} />);
    const status = screen.getByRole('status');
    const hits = container.querySelectorAll<SVGElement>('.fkc-charts__hit-area');
    expect(hits).toHaveLength(ROWS.length);

    fireEvent.mouseOver(hits[0]!);
    expect(status.getAttribute('data-fkc-visible')).toBe('');
    expect(status.querySelector('.fkc-charts__tooltip-title')?.textContent).toBe('W1');
    const tooltip = status;

    // Leaving one category straight into the next is not a leave: nothing hides in between.
    fireEvent.mouseLeave(hits[0]!, { relatedTarget: hits[1] });
    expect(status.getAttribute('data-fkc-visible')).toBe('');
    expect(status.querySelector('.fkc-charts__tooltip-title')?.textContent).toBe('W1');
    fireEvent.mouseOver(hits[1]!);
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toBe(tooltip);
    expect(status.getAttribute('data-fkc-visible')).toBe('');
    expect(status.querySelector('.fkc-charts__tooltip-title')?.textContent).toBe('W2');

    // Truly leaving the plot restores the empty state.
    fireEvent.mouseLeave(hits[1]!);
    expect(status.getAttribute('data-fkc-visible')).toBeNull();
  });
});

describe('Charts — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { Charts: { legend: false } } } }}>
        <Charts type="bar" {...BASE} />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-charts__legend')).toBeNull();
  });

  it('classNames.title lands on the title, style lands on the root, colour feeds its tokens', () => {
    const { container } = render(
      <Charts
        type="bar"
        {...BASE}
        classNames={{ title: 'my-title' }}
        style={{ marginTop: 4 }}
        color="#111"
        background="#eee"
      />
    );
    const root = container.querySelector('.fkc-charts') as HTMLElement;
    expect(root.querySelector('.my-title')).toBeTruthy();
    expect(root.style.marginTop).toBe('4px');
    expect(root.style.getPropertyValue('--fkc-charts-fg')).toBe('#111');
    expect(root.style.getPropertyValue('--fkc-charts-bg')).toBe('#eee');
  });

  it('unstyled drops the base classes but keeps data-* and ARIA', () => {
    const { container } = render(<Charts type="bar" {...BASE} unstyled className="app-chart" />);
    const root = container.querySelector('.app-chart') as HTMLElement;
    expect(root.className.split(' ')).not.toContain('fkc-charts');
    expect(root.getAttribute('data-fkc-type')).toBe('bar');
    expect(root.querySelector('table')).toBeTruthy();
  });
});
