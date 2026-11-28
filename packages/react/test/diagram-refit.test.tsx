/**
 * A diagram must never move or resize on its own.
 *
 * The observer is controlled here so an idle page (same-size entries, sub-pixel
 * jitter, page scroll) can be reproduced exactly, and so the frame in which a
 * refit happens can be observed.
 */
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { Diagram, Bpmn, Flowchart, Hierarchy, OrgChart, MindMap, Pipeline, type DiagramNode, type FlowModel, type HierarchyNode } from '../src/entries/diagrams';
import { FlowEditor } from '../src/entries/flow-editor';

afterEach(cleanup);

const manual: DiagramNode[] = [
  { id: 'a', label: 'A', x: 0, y: 0 },
  { id: 'b', label: 'B', x: 90, y: 0 }
];
const flow: FlowModel = {
  version: 1,
  notation: 'flowchart',
  nodes: [
    { id: 'a', kind: 'start', label: 'Start' },
    { id: 'b', kind: 'end', label: 'End' }
  ],
  edges: [{ id: 'e', from: 'a', to: 'b' }]
};
const tree: HierarchyNode = { id: 'a', label: 'A', children: [{ id: 'b', label: 'B' }] };

const view = () => {
  const [x, y, k] = (document.querySelector('.fkc-diagram__view')!.getAttribute('data-fkc-view') ?? '0 0 1').split(' ').map(Number);
  return { x: x!, y: y!, k: k! };
};
const svgBox = () => document.querySelector('.fkc-diagram__svg')!.getAttribute('viewBox');
const rect = (width: number, height: number, left = 0, top = 0): DOMRect => ({
  width,
  height,
  left,
  top,
  right: left + width,
  bottom: top + height,
  x: left,
  y: top,
  toJSON: () => ({})
});

describe('Diagram core — no idle refits and no scroll dependence', () => {
  class Observer {
    static instances: Observer[] = [];
    callback: ResizeObserverCallback;
    targets: Element[] = [];
    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
      Observer.instances.push(this);
    }
    observe(target: Element) {
      this.targets.push(target);
    }
    unobserve() {}
    disconnect() {}
  }

  let content: { width: number; height: number };
  let page: { width: number; height: number; left: number; top: number };
  let frames: FrameRequestCallback[];

  const setContent = (width: number, height: number) => {
    content = { width, height };
    page = { ...page, width, height };
  };

  const fireEntry = () => {
    const observer = Observer.instances.at(-1)!;
    const entry = { target: observer.targets[0]!, contentRect: rect(content.width, content.height) } as ResizeObserverEntry;
    act(() => observer.callback([entry], observer as unknown as ResizeObserver));
  };

  /** Runs the frames the observer scheduled; a real refit is visible only after this. */
  const flush = () => {
    act(() => {
      for (const frame of frames.splice(0)) frame(0);
    });
  };

  beforeEach(() => {
    content = { width: 300, height: 200 };
    page = { width: 300, height: 200, left: 0, top: 0 };
    frames = [];
    Observer.instances = [];
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => content.width });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => content.height });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => rect(page.width, page.height, page.left, page.top));
    vi.stubGlobal('ResizeObserver', Observer);
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      frames[id - 1] = () => undefined;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  const diagram = <Diagram label="r" layout="manual" nodes={manual} edges={[]} />;

  it('fits once on the first measure', () => {
    render(diagram);
    flush();
    expect(view().k).toBeCloseTo((300 - 48) / 250, 3);
    expect(svgBox()).toBe('0 0 300 200');
  });

  it('ignores a ResizeObserver entry with the same size', () => {
    render(diagram);
    flush();
    const before = view();
    const box = svgBox();
    fireEntry();
    expect(frames).toHaveLength(0);
    flush();
    expect(view()).toEqual(before);
    expect(svgBox()).toBe(box);
  });

  it('ignores a sub-pixel change instead of resizing the canvas', () => {
    render(diagram);
    flush();
    const before = view();
    setContent(300.4, 200);
    fireEntry();
    expect(frames).toHaveLength(0);
    flush();
    expect(svgBox()).toBe('0 0 300 200');
    expect(view()).toEqual(before);
  });

  it('measures and fits a real size change in a frame, never inside the observer callback', () => {
    render(diagram);
    flush();
    const before = view();
    setContent(420, 320);
    fireEntry();
    expect(frames).toHaveLength(1);
    expect(view()).toEqual(before);
    flush();
    expect(view().k).toBeCloseTo((420 - 48) / 250, 3);
  });

  it('does not schedule another refit when the refit itself fires the observer', () => {
    render(diagram);
    flush();
    setContent(420, 320);
    fireEntry();
    expect(frames).toHaveLength(1);
    flush();
    const fitted = view();
    expect(frames).toHaveLength(0);
    fireEntry(); // the viewBox change from the fit fires the observer again
    expect(frames).toHaveLength(0);
    flush();
    expect(view()).toEqual(fitted);
  });

  it('does not change the transform when the page scrolls', () => {
    render(diagram);
    flush();
    const before = view();
    page = { ...page, left: -600, top: -600 };
    fireEvent.scroll(window);
    fireEntry();
    flush();
    expect(view()).toEqual(before);
    expect(svgBox()).toBe('0 0 300 200');
  });

  it('fits from the content box, not from a bounding rect moved or resized by the page', () => {
    render(diagram);
    flush();
    const before = view();
    // A scrollbar changes getBoundingClientRect().width without changing the plot's content box.
    page = { ...page, left: -600, width: 280 };
    fireEntry();
    expect(frames).toHaveLength(0);
    flush();
    expect(view()).toEqual(before);
    expect(svgBox()).toBe('0 0 300 200');
  });

  it('keeps a user zoom until fitKey changes or the user presses Fit', () => {
    const { rerender } = render(<Diagram label="r" layout="manual" nodes={manual} edges={[]} fitKey="editor" />);
    flush();
    fireEvent.click(document.querySelector('.fkc-diagram__control')!); // zoom in
    const zoomed = view();
    setContent(420, 320);
    fireEntry();
    flush();
    expect(view().k).toBe(zoomed.k);
    rerender(<Diagram label="r" layout="manual" nodes={manual} edges={[]} fitKey="other" />);
    expect(view().k).not.toBe(zoomed.k);
    fireEvent.click(document.querySelectorAll('.fkc-diagram__control')[2]!); // Fit
    const fitted = view();
    page = { ...page, left: -600, top: -600 };
    fireEvent.scroll(window);
    fireEntry();
    flush();
    expect(view()).toEqual(fitted);
  });
});

describe('Diagram core — every component built on the diagram core', () => {
  class Observer {
    static instances: Observer[] = [];
    callback: ResizeObserverCallback;
    targets: Element[] = [];
    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
      Observer.instances.push(this);
    }
    observe(target: Element) {
      this.targets.push(target);
    }
    unobserve() {}
    disconnect() {}
  }

  let frames: FrameRequestCallback[];

  beforeEach(() => {
    frames = [];
    Observer.instances = [];
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 300 });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 200 });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => rect(300, 200));
    vi.stubGlobal('ResizeObserver', Observer);
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      frames[id - 1] = () => undefined;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  const cases: Array<[string, () => ReactElement]> = [
    ['Diagram', () => diagram()],
    ['Flowchart', () => <Flowchart model={flow} />],
    ['Bpmn', () => <Bpmn model={{ ...flow, notation: 'bpmn' }} />],
    ['Flow editor', () => <FlowEditor defaultValue={flow} />],
    ['Hierarchy org', () => <OrgChart root={tree} />],
    ['Hierarchy mind', () => <MindMap root={tree} />],
    ['Pipeline', () => <Pipeline label="p" stages={[{ id: 's', label: 'Build' }, { id: 't', label: 'Ship' }]} />]
  ];

  const diagram = () => <Diagram label="r" layout="manual" nodes={manual} edges={[]} />;

  for (const [name, element] of cases) {
    it(`${name}: an idle observer entry leaves the fitted view alone`, () => {
      render(element());
      act(() => {
        for (const frame of frames.splice(0)) frame(0);
      });
      const before = view();
      const box = svgBox();
      const observer = Observer.instances.at(-1)!;
      const entry = { target: observer.targets[0]!, contentRect: rect(300, 200) } as ResizeObserverEntry;
      act(() => observer.callback([entry], observer as unknown as ResizeObserver));
      expect(frames).toHaveLength(0);
      act(() => {
        for (const frame of frames.splice(0)) frame(0);
      });
      expect(view()).toEqual(before);
      expect(svgBox()).toBe(box);
    });
  }
});
