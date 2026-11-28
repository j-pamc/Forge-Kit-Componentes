/**
 * Spec tests — Diagram (spec/components/Diagram.md; contract: src/Diagram/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Diagram, OrgChart, MindMap, Pipeline, type DiagramNode, type DiagramEdge } from '../src/entries/diagrams';
import { DiagramExporter } from '../src/Diagram/export';
import * as main from '../src';

afterEach(cleanup);

const nodes: DiagramNode[] = [
  { id: 'a', label: 'Plan', description: 'Decide scope' },
  { id: 'b', label: 'Build', badge: 'Running' },
  { id: 'c', label: 'Docs' },
  { id: 'd', label: 'Ship' }
];
const edges: DiagramEdge[] = [
  { from: 'a', to: 'b' },
  { from: 'a', to: 'c' },
  { from: 'b', to: 'd' }
];

const node = (id: string) => document.querySelector<SVGGElement>(`.fkc-diagram__node[data-fkc-node="${id}"]`)!;
const at = (id: string) => {
  const match = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(node(id).getAttribute('transform') ?? '');
  return { x: Number(match?.[1]), y: Number(match?.[2]) };
};
const view = () => {
  const [x, y, k] = (document.querySelector('.fkc-diagram__view')!.getAttribute('data-fkc-view') ?? '0 0 1').split(' ').map(Number);
  return { x: x!, y: y!, k: k! };
};

describe('Diagram — entry', () => {
  it('lives in the diagrams entry and no longer in the main entry (ADR-0006)', () => {
    expect(typeof Diagram).toBe('object');
    for (const name of ['Diagram', 'OrgChart', 'MindMap', 'Pipeline']) {
      expect((main as Record<string, unknown>)[name]).toBeUndefined();
    }
    expect(typeof OrgChart).toBe('object');
    expect(typeof MindMap).toBe('object');
    expect(typeof Pipeline).toBe('object');
  });
});

describe('Diagram — structure and names (rule 1)', () => {
  it('is a labelled group and each node is an image named by label, description and badge', () => {
    render(<Diagram label="Release" nodes={nodes} edges={edges} />);
    const svg = screen.getByRole('group', { name: 'Release' });
    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(screen.getByRole('img', { name: 'Plan. Decide scope' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Build. Running' })).toBeTruthy();
  });

  it('with onSelect nodes are buttons, the selected one is pressed, and activation calls onSelect', () => {
    const onSelect = vi.fn();
    render(<Diagram label="Release" nodes={nodes} edges={edges} onSelect={onSelect} selected="b" />);
    const build = screen.getByRole('button', { name: 'Build. Running' });
    expect(build.getAttribute('aria-pressed')).toBe('true');
    expect(build.hasAttribute('data-fkc-selected')).toBe(true);
    expect(screen.getByRole('button', { name: 'Docs' }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Docs' }));
    expect(onSelect).toHaveBeenCalledWith('c');
  });

  it('data-fkc-tone is carried by the node', () => {
    render(<Diagram label="Release" nodes={[{ id: 'a', label: 'Bad', tone: 'danger', badge: 'Failed' }]} edges={[]} />);
    expect(node('a').getAttribute('data-fkc-tone')).toBe('danger');
  });
});

describe('Diagram — text alternative (rule 3)', () => {
  it('lists every node with its description, badge and targets in a hidden list', () => {
    const { container } = render(<Diagram label="Release" nodes={nodes} edges={edges} />);
    const hidden = container.querySelector('.fkc-visually-hidden ul')!;
    const items = within(hidden as HTMLElement).getAllByRole('listitem').map((item) => item.textContent);
    expect(items).toHaveLength(4);
    expect(items[0]).toContain('Plan');
    expect(items[0]).toContain('Decide scope');
    expect(items[0]).toContain('leads to Build, Docs');
    expect(items[1]).toContain('Running');
    expect(items[3]).not.toContain('leads to');
  });

  it('the drawing, the edges and the minimap are hidden from assistive technology', () => {
    const { container } = render(<Diagram label="Release" nodes={nodes} edges={edges} minimap />);
    expect(container.querySelector('.fkc-diagram__edges')!.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(container.querySelector('.fkc-diagram__minimap')!.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('Diagram — layout and edges (rule 2)', () => {
  it('layered lays the levels along the main axis: down puts children below, right beside', () => {
    const { rerender } = render(<Diagram label="r" nodes={nodes} edges={edges} />);
    expect(at('b').y).toBeGreaterThan(at('a').y);
    rerender(<Diagram label="r" nodes={nodes} edges={edges} direction="right" />);
    expect(at('b').x).toBeGreaterThan(at('a').x);
  });

  it('tree puts siblings on one level and the parent centred over them', () => {
    render(<Diagram label="r" layout="tree" nodes={nodes} edges={edges} />);
    expect(at('b').y).toBe(at('c').y);
    expect(at('b').x).not.toBe(at('c').x);
    expect(at('a').x).toBeGreaterThanOrEqual(Math.min(at('b').x, at('c').x));
    expect(at('a').x).toBeLessThanOrEqual(Math.max(at('b').x, at('c').x));
  });

  it('a forest lays each root out in turn, side by side', () => {
    render(
      <Diagram
        label="r"
        layout="tree"
        nodes={[{ id: 'r1', label: 'R1' }, { id: 'r2', label: 'R2' }, { id: 'k', label: 'K' }]}
        edges={[{ from: 'r1', to: 'k' }]}
      />
    );
    expect(at('r1').y).toBe(at('r2').y);
    expect(at('r1').x).not.toBe(at('r2').x);
  });

  it('manual uses the node coordinates, a missing one being 0', () => {
    render(<Diagram label="r" layout="manual" nodes={[{ id: 'a', label: 'A', x: 40, y: 10 }, { id: 'b', label: 'B' }]} edges={[]} />);
    expect(at('a')).toEqual({ x: 40, y: 10 });
    expect(at('b')).toEqual({ x: 0, y: 0 });
  });

  it('draws one path per valid edge and ignores unknown endpoints', () => {
    const { container } = render(<Diagram label="r" nodes={nodes} edges={[...edges, { from: 'a', to: 'ghost' }, { from: 'ghost', to: 'a' }]} />);
    expect(container.querySelectorAll('path.fkc-diagram__edge')).toHaveLength(3);
  });

  it('draws an arrowhead at the target of every directed edge by default, unless arrows is false', () => {
    const { container, rerender } = render(<Diagram label="r" nodes={nodes} edges={edges} />);
    expect(container.querySelector('path.fkc-diagram__edge')!.getAttribute('marker-end')).toMatch(/^url\(#/);
    rerender(<Diagram label="r" nodes={nodes} edges={edges} arrows={false} />);
    expect(container.querySelector('path.fkc-diagram__edge')!.getAttribute('marker-end')).toBeNull();
  });

  it('never fits below the scale where a node label would render under 12px', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 200,
      height: 120,
      top: 0,
      left: 0,
      right: 200,
      bottom: 120,
      x: 0,
      y: 0,
      toJSON: () => ({})
    } as DOMRect);
    render(
      <Diagram
        label="big"
        layout="manual"
        height={120}
        nodes={[{ id: 'a', label: 'A', x: 0, y: 0 }, { id: 'b', label: 'B', x: 4000, y: 3000 }]}
        edges={[{ from: 'a', to: 'b' }]}
      />
    );
    expect(view().k).toBeGreaterThanOrEqual(12 / 14);
    fireEvent.click(screen.getByRole('button', { name: 'Fit to view' }));
    expect(view().k).toBeGreaterThanOrEqual(12 / 14);
  });

  it('Hierarchy keeps no arrowheads', () => {
    const { container } = render(<OrgChart root={{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B' }] }} />);
    expect(container.querySelector('path.fkc-diagram__edge')!.getAttribute('marker-end')).toBeNull();
  });

  it('an edge to a node that lies before its source is routed from the target, never doubling back', () => {
    const { container } = render(
      <Diagram
        label="r"
        layout="manual"
        direction="right"
        nodes={[{ id: 'a', label: 'A', x: 400, y: 0 }, { id: 'b', label: 'B', x: 0, y: 0 }]}
        edges={[{ from: 'a', to: 'b' }]}
      />
    );
    const d = container.querySelector('path.fkc-diagram__edge')!.getAttribute('d')!;
    expect(d.startsWith('M 160')).toBe(true); // right edge of B (x 0 + 160)
  });

  it('draws the edge label on a surface chip near the line', () => {
    render(<Diagram label="r" nodes={nodes} edges={[{ from: 'a', to: 'b', label: 'then' }]} />);
    expect(document.querySelector('.fkc-diagram__edgelabel')!.textContent).toBe('then');
    expect(document.querySelector('.fkc-diagram__edgelabel-bg')).not.toBeNull();
  });

  it('draws a curved edge in a given colour and rounds orthogonal corners when asked', () => {
    const { container, rerender } = render(
      <Diagram
        label="r"
        layout="manual"
        direction="right"
        nodes={[{ id: 'a', label: 'A', x: 0, y: 0 }, { id: 'b', label: 'B', x: 240, y: 120 }]}
        edges={[{ from: 'a', to: 'b', curve: true, color: 'var(--fkc-chart-2)' }]}
      />
    );
    const curved = container.querySelector('path.fkc-diagram__edge')!;
    expect(curved.getAttribute('d')).toContain('C');
    expect(curved.getAttribute('stroke')).toBe('var(--fkc-chart-2)');

    rerender(
      <Diagram
        label="r"
        layout="manual"
        nodes={[{ id: 'a', label: 'A', x: 0, y: 0 }, { id: 'b', label: 'B', x: 240, y: 120 }]}
        edges={[{ from: 'a', to: 'b', cornerRadius: 6 }]}
      />
    );
    expect(container.querySelector('path.fkc-diagram__edge')!.getAttribute('d')).toContain('Q');
  });
});

describe('Diagram — keyboard (rule 4)', () => {
  it('has one tab stop and the arrows move to the nearest node in that direction', () => {
    render(<Diagram label="r" direction="right" layout="tree" nodes={nodes} edges={edges} />);
    const stops = [...document.querySelectorAll('.fkc-diagram__node')].filter((n) => n.getAttribute('tabindex') === '0');
    expect(stops).toHaveLength(1);
    node('a').focus();
    fireEvent.keyDown(node('a'), { key: 'ArrowRight' });
    expect(['b', 'c']).toContain(document.activeElement?.getAttribute('data-fkc-node'));
    const first = document.activeElement as SVGGElement;
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(node('a'));
  });

  it('ArrowDown and ArrowUp move between siblings of a right-to-left layout', () => {
    render(<Diagram label="r" direction="right" layout="tree" nodes={nodes} edges={edges} />);
    const upper = at('b').y < at('c').y ? 'b' : 'c';
    const lower = upper === 'b' ? 'c' : 'b';
    node(upper).focus();
    fireEvent.keyDown(node(upper), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(node(lower));
    fireEvent.keyDown(node(lower), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(node(upper));
  });

  it('Home and End go to the first and last node, and a key with nothing in that direction stays', () => {
    render(<Diagram label="r" nodes={nodes} edges={edges} />);
    node('b').focus();
    fireEvent.keyDown(node('b'), { key: 'End' });
    expect(document.activeElement).toBe(node('d'));
    fireEvent.keyDown(node('d'), { key: 'Home' });
    expect(document.activeElement).toBe(node('a'));
    fireEvent.keyDown(node('a'), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(node('a'));
  });

  it('Enter and Space call onSelect', () => {
    const onSelect = vi.fn();
    render(<Diagram label="r" nodes={nodes} edges={edges} onSelect={onSelect} />);
    node('c').focus();
    fireEvent.keyDown(node('c'), { key: 'Enter' });
    fireEvent.keyDown(node('c'), { key: ' ' });
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenLastCalledWith('c');
  });

  it('the plot is described by the keyboard instructions', () => {
    render(<Diagram label="r" nodes={nodes} edges={edges} />);
    const id = screen.getByRole('group', { name: 'r' }).getAttribute('aria-describedby');
    expect(document.getElementById(id!)!.textContent).toContain('Arrow keys move between nodes');
  });
});

describe('Diagram — pan and zoom (rule 5)', () => {
  it('the zoom buttons change the scale within 0.1 and 4, Fit restores it', () => {
    render(<Diagram label="r" nodes={nodes} edges={edges} />);
    const k0 = view().k;
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(view().k).toBeGreaterThan(k0);
    // Each click scales by 1.25 within [0.1, 4]; 12 in and 24 out reach both clamps
    // with room to spare, without 120 re-renders under load.
    for (let i = 0; i < 12; i += 1) fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(view().k).toBeLessThanOrEqual(4);
    for (let i = 0; i < 24; i += 1) fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(view().k).toBeGreaterThanOrEqual(0.1);
    fireEvent.click(screen.getByRole('button', { name: 'Fit to view' }));
    expect(view().k).toBeCloseTo(k0, 5);
  });

  it('+, - and 0 zoom and fit from a focused node, and ctrl with the wheel zooms', () => {
    render(<Diagram label="r" nodes={nodes} edges={edges} />);
    const k0 = view().k;
    node('a').focus();
    fireEvent.keyDown(node('a'), { key: '+' });
    const zoomed = view().k;
    expect(zoomed).toBeGreaterThan(k0);
    fireEvent.keyDown(node('a'), { key: '-' });
    expect(view().k).toBeLessThan(zoomed);
    fireEvent.keyDown(node('a'), { key: '+' });
    fireEvent.keyDown(node('a'), { key: '0' });
    expect(view().k).toBeCloseTo(k0, 5);
    const svg = screen.getByRole('group', { name: 'r' });
    fireEvent.wheel(svg, { deltaY: -200, ctrlKey: true, clientX: 10, clientY: 10 });
    expect(view().k).toBeGreaterThan(k0);
  });

  it('a wheel without ctrl does not zoom', () => {
    render(<Diagram label="r" nodes={nodes} edges={edges} />);
    const k0 = view().k;
    fireEvent.wheel(screen.getByRole('group', { name: 'r' }), { deltaY: -200 });
    expect(view().k).toBe(k0);
  });

  it('Shift with an arrow pans the view', () => {
    render(<Diagram label="r" nodes={nodes} edges={edges} />);
    const x0 = view().x;
    node('a').focus();
    fireEvent.keyDown(node('a'), { key: 'ArrowRight', shiftKey: true });
    expect(view().x).not.toBe(x0);
  });

  it('dragging the background pans after 3 px; a smaller move is a click', () => {
    render(<Diagram label="r" nodes={nodes} edges={edges} />);
    const svg = screen.getByRole('group', { name: 'r' });
    const start = view();
    fireEvent.pointerDown(svg, { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 101, clientY: 100 });
    fireEvent.pointerUp(svg, { pointerId: 1, clientX: 101, clientY: 100 });
    expect(view().x).toBe(start.x);
    fireEvent.pointerDown(svg, { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 160, clientY: 120 });
    fireEvent.pointerUp(svg, { pointerId: 1, clientX: 160, clientY: 120 });
    expect(view().x).toBeCloseTo(start.x + 60, 5);
    expect(view().y).toBeCloseTo(start.y + 20, 5);
  });

  it('dragging a node does not pan', () => {
    render(<Diagram label="r" nodes={nodes} edges={edges} />);
    const start = view();
    fireEvent.pointerDown(node('a'), { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(node('a'), { pointerId: 1, clientX: 200, clientY: 100 });
    fireEvent.pointerUp(node('a'), { pointerId: 1, clientX: 200, clientY: 100 });
    expect(view().x).toBe(start.x);
  });

  it('controls={false} hides the controls group', () => {
    const { rerender } = render(<Diagram label="r" nodes={nodes} edges={edges} />);
    expect(screen.getByRole('group', { name: 'View controls' })).toBeTruthy();
    rerender(<Diagram label="r" nodes={nodes} edges={edges} controls={false} />);
    expect(screen.queryByRole('group', { name: 'View controls' })).toBeNull();
  });
});

describe('Diagram — minimap (rule 6)', () => {
  it('shows one rectangle per node and the visible area, only when asked', () => {
    const { container, rerender } = render(<Diagram label="r" nodes={nodes} edges={edges} />);
    expect(container.querySelector('.fkc-diagram__minimap')).toBeNull();
    rerender(<Diagram label="r" nodes={nodes} edges={edges} minimap />);
    expect(container.querySelectorAll('.fkc-diagram__minimap rect.fkc-diagram__mininode')).toHaveLength(4);
    expect(container.querySelector('.fkc-diagram__minimap .fkc-diagram__miniview')).not.toBeNull();
  });

  it('is decorative: hidden from assistive technology and never moves the view', () => {
    const { container } = render(<Diagram label="r" nodes={nodes} edges={edges} minimap />);
    const map = container.querySelector('.fkc-diagram__minimap')!;
    expect(map.getAttribute('aria-hidden')).toBe('true');
    const before = view();
    fireEvent.click(map, { clientX: 10, clientY: 10 });
    expect(view()).toEqual(before);
  });
});

describe('Diagram — export (rule 7)', () => {
  const exporter = { exportable: DiagramExporter };
  const stubDownload = () => {
    const downloads: Array<{ name: string }> = [];
    const blobs: Blob[] = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      blobs.push(blob as Blob);
      return 'blob:fkc';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push({ name: this.download });
    });
    return { downloads, blobs };
  };

  it('offers nothing by default, all three formats with export, and a chosen list', () => {
    const { rerender } = render(<Diagram label="Release plan" nodes={nodes} edges={edges} />);
    expect(screen.queryByRole('group', { name: 'Export' })).toBeNull();
    rerender(<Diagram label="Release plan" nodes={nodes} edges={edges} export {...exporter} />);
    expect(within(screen.getByRole('group', { name: 'Export' })).getAllByRole('button').map((b) => b.textContent)).toEqual(['Export SVG', 'Export PNG', 'Export JSON']);
    rerender(<Diagram label="Release plan" nodes={nodes} edges={edges} export={['json']} {...exporter} />);
    expect(within(screen.getByRole('group', { name: 'Export' })).getAllByRole('button')).toHaveLength(1);
  });

  it('JSON holds the nodes, the edges and the positions', async () => {
    const { blobs, downloads } = stubDownload();
    render(<Diagram label="Release plan" nodes={nodes} edges={edges} export={['json']} {...exporter} />);
    fireEvent.click(screen.getByRole('button', { name: 'Export JSON' }));
    expect(downloads[0]!.name).toBe('release-plan.json');
    const data = JSON.parse(await blobs[0]!.text());
    expect(data.nodes).toHaveLength(4);
    expect(data.edges).toHaveLength(3);
    expect(Object.keys(data.positions).sort()).toEqual(['a', 'b', 'c', 'd']);
    expect(typeof data.positions.a.x).toBe('number');
  });

  it('SVG is the drawing with a namespace and a background rectangle', async () => {
    const { blobs, downloads } = stubDownload();
    render(
      <div style={{ backgroundColor: 'rgb(16, 32, 48)' }}>
        <Diagram label="Release plan" nodes={nodes} edges={edges} export={['svg']} {...exporter} />
      </div>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Export SVG' }));
    expect(downloads[0]!.name).toBe('release-plan.svg');
    const text = await blobs[0]!.text();
    expect(text).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(text).toMatch(/<rect[^>]*style="fill:rgb\(16, 32, 48\)"/);
  });

  it('PNG rasterises the svg at twice the size through a canvas', async () => {
    const { downloads } = stubDownload();
    const drawn: number[][] = [];
    class FakeImage {
      onload: (() => void) | null = null;
      width = 0;
      height = 0;
      set src(_value: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal('Image', FakeImage);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () => ({ drawImage: (_image: unknown, ...args: number[]) => drawn.push(args), scale: () => undefined, fillRect: () => undefined, fillStyle: '' }) as unknown as CanvasRenderingContext2D
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, callback: BlobCallback) {
      callback(new Blob(['png'], { type: 'image/png' }));
    });
    render(<Diagram label="Release plan" nodes={nodes} edges={edges} export={['png']} {...exporter} />);
    fireEvent.click(screen.getByRole('button', { name: 'Export PNG' }));
    await vi.waitFor(() => expect(downloads.length).toBe(1));
    expect(downloads[0]!.name).toBe('release-plan.png');
    expect(drawn.length).toBe(1);
    vi.unstubAllGlobals();
  });

  it('shows no export buttons without nodes', () => {
    render(<Diagram label="Release plan" nodes={[]} edges={[]} export {...exporter} />);
    expect(screen.queryByRole('group', { name: 'Export' })).toBeNull();
  });
});

describe('Diagram — expand toggles (rule 8)', () => {
  it('shows a named toggle inside an expandable node; it calls onNodeToggle and never onSelect', () => {
    const onNodeToggle = vi.fn();
    const onSelect = vi.fn();
    render(
      <Diagram
        label="r"
        nodes={[{ id: 'a', label: 'Plan', expandable: true, expanded: true }, { id: 'b', label: 'Build', expandable: true, expanded: false }]}
        edges={[]}
        onNodeToggle={onNodeToggle}
        onSelect={onSelect}
      />
    );
    const collapse = screen.getByRole('button', { name: 'Collapse Plan' });
    expect(collapse.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Expand Build' }).getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(collapse);
    expect(onNodeToggle).toHaveBeenCalledWith('a');
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe('Diagram — states and styles (rules 9 and 10)', () => {
  it('no nodes renders the empty text instead of the svg', () => {
    const { container } = render(<Diagram label="r" nodes={[]} edges={[]} />);
    expect(screen.getByText('Nothing to show')).toBeTruthy();
    expect(container.querySelector('svg.fkc-diagram__svg')).toBeNull();
  });

  it('the stylesheet respects reduced motion and forced colors and uses no literal colours', () => {
    const css = readFileSync(path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'diagram.css'), 'utf8');
    expect(css).toContain('@layer fkc.components');
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*transition: none/);
    expect(css).toMatch(/forced-colors: active[\s\S]*CanvasText/);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
});

describe('Diagram — shapes and states (rule 10, V4a)', () => {
  const shaped = [
    { id: 'a', label: 'Start', shape: 'pill' as const },
    { id: 'b', label: 'Choose', shape: 'diamond' as const, glyph: '×', kindLabel: 'gateway', badge: 'Active', issue: 'warning' as const },
    { id: 'c', label: 'Work', outline: 'thick' as const },
    { id: 'd', label: 'Wait', shape: 'ellipse' as const, outline: 'double' as const },
    { id: 'e', label: 'Skewed', shape: 'parallelogram' as const },
    { id: 'f', label: 'Inner', shape: 'subprocess' as const }
  ];
  const node = (id: string) => document.querySelector<SVGGElement>(`.fkc-diagram__node[data-fkc-node="${id}"]`)!;

  it('draws each shape and sets its attributes, leaving the default box without any', () => {
    render(<Diagram label="Shapes" nodes={shaped} edges={[]} />);
    expect(node('a').getAttribute('data-fkc-shape')).toBe('pill');
    expect(node('a').querySelector('rect')!.getAttribute('rx')).toBe('28');
    expect(node('b').querySelector('polygon')).not.toBeNull();
    expect(node('c').hasAttribute('data-fkc-shape')).toBe(false);
    expect(node('c').getAttribute('data-fkc-outline')).toBe('thick');
    expect(node('d').querySelector('ellipse.fkc-diagram__box-inner')).not.toBeNull();
    expect(node('e').querySelector('polygon')).not.toBeNull();
    expect(node('f').querySelector('.fkc-diagram__bars')).not.toBeNull();
  });

  it('reads the kind after the label, never draws it, and draws the glyph', () => {
    render(<Diagram label="Shapes" nodes={shaped} edges={[]} />);
    expect(node('b').getAttribute('aria-label')).toBe('Choose. gateway. Active');
    expect(node('b').textContent).not.toContain('gateway');
    expect(node('b').querySelector('.fkc-diagram__glyph')!.textContent).toBe('×');
    expect(node('b').getAttribute('data-fkc-issue')).toBe('warning');
    expect(document.querySelector('.fkc-visually-hidden ul')!.textContent).toContain('Choose, gateway, Active');
  });

  it('puts the state of an edge on its line', () => {
    const { container } = render(
      <Diagram
        label="States"
        nodes={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }]}
        edges={[{ from: 'a', to: 'b', state: 'done' }, { from: 'b', to: 'c' }]}
      />
    );
    const lines = Array.from(container.querySelectorAll('path.fkc-diagram__edge'));
    expect(lines[0]!.getAttribute('data-fkc-state')).toBe('done');
    expect(lines[1]!.hasAttribute('data-fkc-state')).toBe(false);
  });

  it('keeps the stroke widths on tokens that exist', () => {
    const css = readFileSync(path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'diagram.css'), 'utf8');
    expect(css).not.toContain('--fkc-stroke-3');
    expect(css).toContain('--fkc-diagram-stroke-strong: calc(var(--fkc-stroke-2) + var(--fkc-stroke-1))');
  });
});

describe('Diagram — moving nodes (onNodeMove, V4b)', () => {
  const manual = [
    { id: 'a', label: 'A', x: 0, y: 0 },
    { id: 'b', label: 'B', x: 300, y: 100 }
  ];

  it('is off without onNodeMove: no movable mark, and Alt with an arrow still only moves the focus', () => {
    render(<Diagram label="m" layout="manual" nodes={manual} edges={[]} />);
    expect(document.querySelector('.fkc-diagram__svg')!.hasAttribute('data-fkc-movable')).toBe(false);
    node('a').focus();
    fireEvent.keyDown(node('a'), { key: 'ArrowRight', altKey: true });
    expect(document.activeElement).toBe(node('b'));
  });

  it('Alt with an arrow moves the focused node by 8 units, Alt and Shift by 32', () => {
    const onNodeMove = vi.fn();
    render(<Diagram label="m" layout="manual" nodes={manual} edges={[]} onNodeMove={onNodeMove} />);
    expect(document.querySelector('.fkc-diagram__svg')!.hasAttribute('data-fkc-movable')).toBe(true);
    node('b').focus();
    fireEvent.keyDown(node('b'), { key: 'ArrowRight', altKey: true });
    fireEvent.keyDown(node('b'), { key: 'ArrowUp', altKey: true });
    fireEvent.keyDown(node('b'), { key: 'ArrowDown', altKey: true, shiftKey: true });
    fireEvent.keyDown(node('b'), { key: 'ArrowLeft', altKey: true, shiftKey: true });
    expect(onNodeMove.mock.calls).toEqual([
      ['b', 308, 100],
      ['b', 300, 92],
      ['b', 300, 132],
      ['b', 268, 100]
    ]);
  });

  it('dragging a node moves it by the pointer distance in svg units, after 3 px, and does not select it', () => {
    const onNodeMove = vi.fn();
    const onSelect = vi.fn();
    render(<Diagram label="m" layout="manual" nodes={manual} edges={[]} onNodeMove={onNodeMove} onSelect={onSelect} />);
    const k = view().k;
    fireEvent.pointerDown(node('b'), { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(node('b'), { pointerId: 1, clientX: 102, clientY: 100 });
    expect(onNodeMove).not.toHaveBeenCalled();
    fireEvent.pointerMove(node('b'), { pointerId: 1, clientX: 100 + 60 * k, clientY: 100 + 30 * k });
    expect(onNodeMove).toHaveBeenLastCalledWith('b', 360, 130);
    fireEvent.pointerUp(node('b'), { pointerId: 1, clientX: 100 + 60 * k, clientY: 100 + 30 * k });
    fireEvent.click(node('b'));
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(node('b'));
    expect(onSelect).toHaveBeenCalledWith('b');
  });

  it('a drag does not pan the view', () => {
    render(<Diagram label="m" layout="manual" nodes={manual} edges={[]} onNodeMove={() => {}} />);
    const start = view();
    fireEvent.pointerDown(node('a'), { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(node('a'), { pointerId: 1, clientX: 80, clientY: 10 });
    fireEvent.pointerUp(node('a'), { pointerId: 1, clientX: 80, clientY: 10 });
    expect(view().x).toBe(start.x);
  });

  it('keeps the view when only fitKey is unchanged, and refits otherwise', () => {
    const moved = [manual[0]!, { ...manual[1]!, x: 900, y: 600 }];
    const { rerender } = render(<Diagram label="m" layout="manual" nodes={manual} edges={[]} fitKey="two" />);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const zoomed = view().k;
    rerender(<Diagram label="m" layout="manual" nodes={moved} edges={[]} fitKey="two" />);
    expect(view().k).toBe(zoomed);

    const plain = render(<Diagram label="p" layout="manual" nodes={manual} edges={[]} />);
    fireEvent.click(within(plain.container).getByRole('button', { name: 'Zoom in' }));
    const zoomedPlain = Number(/ ([\d.]+)$/.exec(plain.container.querySelector('.fkc-diagram__view')!.getAttribute('data-fkc-view')!)![1]);
    plain.rerender(<Diagram label="p" layout="manual" nodes={moved} edges={[]} />);
    const after = Number(/ ([\d.]+)$/.exec(plain.container.querySelector('.fkc-diagram__view')!.getAttribute('data-fkc-view')!)![1]);
    expect(after).not.toBe(zoomedPlain);
  });
});

describe('Diagram — stable fitting on resize (DG5)', () => {
  const manual: DiagramNode[] = [
    { id: 'a', label: 'A', x: 0, y: 0 },
    { id: 'b', label: 'B', x: 90, y: 0 }
  ];
  // bounds: 250 × 56, so a 300 × 200 plot fits at k = (300 - 48) / 250 = 1.008.
  const firstFit = (300 - 48) / 250;

  class ResizeObserverMock {
    static instances: ResizeObserverMock[] = [];
    callback: ResizeObserverCallback;
    targets: Element[] = [];

    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
      ResizeObserverMock.instances.push(this);
    }

    observe(target: Element) {
      this.targets.push(target);
    }

    unobserve() {}
    disconnect() {}

    trigger() {
      this.callback([], this as unknown as ResizeObserver);
    }
  }

  let width = 0;
  let height = 0;
  const rectangle = (w: number, h: number): DOMRect => ({
    width: w,
    height: h,
    top: 0,
    left: 0,
    right: w,
    bottom: h,
    x: 0,
    y: 0,
    toJSON: () => ({})
  });

  const setup = (w: number, h: number) => {
    width = w;
    height = h;
    ResizeObserverMock.instances = [];
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => width });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => height });
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 0;
    });
    return {
      resize(nextWidth: number, nextHeight: number) {
        width = nextWidth;
        height = nextHeight;
        act(() => ResizeObserverMock.instances.at(-1)?.trigger());
      }
    };
  };

  const diagram = () => <Diagram label="r" layout="manual" nodes={manual} edges={[]} />;
  const viewElement = () => document.querySelector('.fkc-diagram__view') as SVGGElement;
  const worldCentre = (size: { width: number; height: number }) => {
    const current = view();
    return { x: (size.width / 2 - current.x) / current.k, y: (size.height / 2 - current.y) / current.k };
  };

  afterEach(() => {
    vi.unstubAllGlobals();
    ResizeObserverMock.instances = [];
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  it('fits on the first measure with a non-zero size', () => {
    setup(300, 200);
    render(diagram());
    expect(view().k).toBeCloseTo(firstFit, 3);
    expect(view().x).toBeCloseTo(24, 3);
    expect(view().y).toBeCloseTo(200 / 2 - 28 * firstFit, 2);
  });

  it('does not change the transform when the parent sends new but equal node arrays', () => {
    setup(300, 200);
    const { rerender } = render(diagram());
    const before = view();
    rerender(<Diagram label="r" layout="manual" nodes={manual.map((node) => ({ ...node }))} edges={[]} />);
    expect(view()).toEqual(before);
  });

  it('ignores an entry with the same whole-pixel size, and refits on a 1 px change', () => {
    const resizer = setup(300, 200);
    render(diagram());
    const before = view();
    resizer.resize(300, 200);
    expect(view()).toEqual(before);
    resizer.resize(301, 200);
    expect(view().k).toBeCloseTo((301 - 48) / 250, 3);
  });

  it('refits when the plot really changes size', () => {
    const resizer = setup(300, 200);
    render(diagram());
    const before = view();
    resizer.resize(420, 320);
    expect(view().k).not.toBeCloseTo(before.k, 3);
    expect(view().k).toBeCloseTo((420 - 48) / 250, 3);
  });

  it('after a user zoom a resize keeps the scale and the same world centre', () => {
    const resizer = setup(300, 200);
    render(diagram());
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const zoomed = view();
    const centre = worldCentre({ width: 300, height: 200 });
    resizer.resize(500, 400);
    expect(view().k).toBe(zoomed.k);
    const moved = worldCentre({ width: 500, height: 400 });
    expect(moved.x).toBeCloseTo(centre.x, 3);
    expect(moved.y).toBeCloseTo(centre.y, 3);
  });

  it('never refits on a real resize when an explicit fitKey is set', () => {
    const resizer = setup(300, 200);
    render(<Diagram label="r" layout="manual" nodes={manual} edges={[]} fitKey="editor" />);
    const before = view();
    resizer.resize(500, 400);
    expect(view().k).toBe(before.k);
  });

  it('the Fit button refits to the first view', () => {
    setup(300, 200);
    render(diagram());
    const first = view();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(view().k).not.toBe(first.k);
    fireEvent.click(screen.getByRole('button', { name: 'Fit to view' }));
    expect(view()).toEqual(first);
  });

  it('animates only user zoom, never an automatic refit', () => {
    setup(300, 200);
    const moved: DiagramNode[] = [manual[0]!, { ...manual[1]!, x: 120, y: 0 }];
    const { rerender } = render(diagram());
    expect(viewElement().hasAttribute('data-fkc-transition')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(viewElement().hasAttribute('data-fkc-transition')).toBe(true);

    rerender(<Diagram label="r" layout="manual" nodes={moved} edges={[]} />);
    expect(viewElement().hasAttribute('data-fkc-transition')).toBe(false);
    expect(view().k).toBeCloseTo((300 - 48) / 280, 3);
  });

  it('watches the plot, whose height comes from the height prop rather than the fitted content', () => {
    const resizer = setup(800, 320);
    const { container } = render(<Diagram label="r" nodes={nodes} edges={edges} height={320} />);
    const plot = container.querySelector('.fkc-diagram__plot')!;
    const root = container.querySelector('.fkc-diagram') as HTMLElement;
    const observer = ResizeObserverMock.instances.at(-1)!;
    expect(observer.targets).toEqual([plot]);
    expect(root.style.getPropertyValue('--fkc-diagram-height')).toBe('320px');

    const before = view();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fit to view' }));
    resizer.resize(800, 320);
    expect(view()).toEqual(before);
    expect(root.style.getPropertyValue('--fkc-diagram-height')).toBe('320px');
  });
});
