import { describe, expect, it } from 'vitest';
import {
  addNode,
  connect,
  createHistory,
  moveNode,
  placeNodes,
  removeEdge,
  removeNode,
  setEdge,
  setNode
} from '../src/Flowchart/edit';
import type { FlowModel } from '../src/Flowchart/model';

const deepFreeze = <T>(value: T): T => {
  if (value && typeof value === 'object') {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
  }
  return value;
};

const base = (): FlowModel =>
  deepFreeze({
    version: 1,
    notation: 'flowchart',
    nodes: [
      { id: 'start', kind: 'start', label: 'Start' },
      { id: 'work', kind: 'process', label: 'Work' },
      { id: 'end', kind: 'end', label: 'End' }
    ],
    edges: [
      { id: 'edge-1', from: 'start', to: 'work' },
      { id: 'edge-2', from: 'work', to: 'end' }
    ]
  });

const positioned = (): FlowModel =>
  deepFreeze({
    ...base(),
    nodes: [
      { id: 'start', kind: 'start', label: 'Start', x: 0, y: 0 },
      { id: 'work', kind: 'process', label: 'Work', x: 0, y: 112 },
      { id: 'end', kind: 'end', label: 'End', x: 0, y: 224 }
    ]
  } as FlowModel);

describe('placeNodes', () => {
  it('gives every node without a position the one the layered layout gives', () => {
    const placed = placeNodes(base());
    expect(placed.nodes.every((node) => typeof node.x === 'number' && typeof node.y === 'number')).toBe(true);
    const ys = placed.nodes.map((node) => node.y!);
    expect(ys[0]).toBeLessThan(ys[1]!);
    expect(ys[1]).toBeLessThan(ys[2]!);
  });

  it('keeps the nodes that already have a position and returns the same model when none is missing', () => {
    const model = positioned();
    expect(placeNodes(model)).toBe(model);
    const partial: FlowModel = { ...base(), nodes: [{ ...base().nodes[0]!, x: 500, y: 40 }, ...base().nodes.slice(1)] };
    const placed = placeNodes(partial);
    expect(placed.nodes[0]).toMatchObject({ x: 500, y: 40 });
    expect(typeof placed.nodes[1]!.x).toBe('number');
  });

  it('does not change its input', () => {
    expect(() => placeNodes(base())).not.toThrow();
  });
});

describe('addNode', () => {
  it('adds a node with the smallest unused id and places it below the lowest node', () => {
    const { model, id } = addNode(positioned(), 'process');
    expect(id).toBe('process-1');
    expect(model.nodes).toHaveLength(4);
    const added = model.nodes.find((node) => node.id === id)!;
    expect(added).toMatchObject({ kind: 'process', label: 'process', x: 0 });
    expect(added.y!).toBeGreaterThan(224);
    const second = addNode(model, 'process');
    expect(second.id).toBe('process-2');
  });

  it('fills the gap left by a removed id', () => {
    let model = positioned();
    model = addNode(model, 'process').model;
    model = addNode(model, 'process').model;
    model = removeNode(model, 'process-1');
    expect(addNode(model, 'process').id).toBe('process-1');
  });

  it('takes the label and position from the options', () => {
    const { model, id } = addNode(positioned(), 'decision', { label: 'Ready?', x: 300, y: 80 });
    expect(model.nodes.find((node) => node.id === id)).toMatchObject({ label: 'Ready?', x: 300, y: 80 });
  });

  it('writes the position of every node, so the editor never moves one by itself afterwards', () => {
    const { model } = addNode(base(), 'process');
    expect(model.nodes.every((node) => typeof node.x === 'number')).toBe(true);
  });

  it('starts at the origin in an empty model', () => {
    const empty: FlowModel = { version: 1, notation: 'flowchart', nodes: [], edges: [] };
    const { model, id } = addNode(empty, 'start');
    expect(model.nodes[0]).toMatchObject({ id, x: 0, y: 0 });
  });

  it('refuses a kind outside the notation', () => {
    const model = positioned();
    const result = addNode(model, 'userTask');
    expect(result.model).toBe(model);
    expect(result.id).toBe('');
    expect(addNode({ ...model, notation: 'bpmn' }, 'process').id).toBe('');
  });
});

describe('moveNode', () => {
  it('moves a node to whole units', () => {
    const moved = moveNode(positioned(), 'work', 10.6, 20.2);
    expect(moved.nodes[1]).toMatchObject({ x: 11, y: 20 });
  });

  it('returns the same model for the same position or an unknown node', () => {
    const model = positioned();
    expect(moveNode(model, 'work', 0, 112)).toBe(model);
    expect(moveNode(model, 'ghost', 1, 1)).toBe(model);
  });
});

describe('setNode', () => {
  it('changes the label, the description and the kind', () => {
    let model = setNode(positioned(), 'work', { label: 'Do the work' });
    model = setNode(model, 'work', { description: 'Soon' });
    model = setNode(model, 'work', { kind: 'decision' });
    expect(model.nodes[1]).toMatchObject({ label: 'Do the work', description: 'Soon', kind: 'decision' });
  });

  it('removes the description when it is emptied', () => {
    const model = setNode(setNode(positioned(), 'work', { description: 'x' }), 'work', { description: '' });
    expect('description' in model.nodes[1]!).toBe(false);
  });

  it('ignores a kind outside the notation and returns the same model when nothing changes', () => {
    const model = positioned();
    expect(setNode(model, 'work', { kind: 'userTask' })).toBe(model);
    expect(setNode(model, 'work', { label: 'Work' })).toBe(model);
    expect(setNode(model, 'ghost', { label: 'x' })).toBe(model);
  });
});

describe('removeNode and removeEdge', () => {
  it('removes a node with the edges that touch it', () => {
    const model = removeNode(positioned(), 'work');
    expect(model.nodes.map((node) => node.id)).toEqual(['start', 'end']);
    expect(model.edges).toEqual([]);
  });

  it('removes one edge', () => {
    const model = removeEdge(positioned(), 'edge-1');
    expect(model.edges.map((edge) => edge.id)).toEqual(['edge-2']);
  });

  it('returns the same model for an unknown id', () => {
    const model = positioned();
    expect(removeNode(model, 'ghost')).toBe(model);
    expect(removeEdge(model, 'ghost')).toBe(model);
  });
});

describe('connect', () => {
  const free = (): FlowModel => ({
    ...positioned(),
    nodes: [...positioned().nodes, { id: 'other', kind: 'process', label: 'Other', x: 200, y: 112 }]
  });

  it('adds an edge with the smallest unused id', () => {
    const { model, id } = connect(free(), 'start', 'other');
    expect(id).toBe('edge-3');
    expect(model.edges.at(-1)).toEqual({ id: 'edge-3', from: 'start', to: 'other' });
  });

  it('refuses a missing endpoint, a repeated pair, an edge out of an end and one into a start', () => {
    const model = free();
    for (const [from, to] of [
      ['start', 'ghost'],
      ['ghost', 'work'],
      ['start', 'work'],
      ['end', 'other'],
      ['other', 'start']
    ] as const) {
      const result = connect(model, from, to);
      expect(result.model).toBe(model);
      expect(result.id).toBe('');
    }
  });

  it('allows a self loop, which validation then warns about', () => {
    expect(connect(free(), 'other', 'other').id).toBe('edge-3');
  });

  it('sets the label and the condition of an edge, and removes them when emptied', () => {
    let model = setEdge(positioned(), 'edge-2', { label: 'yes', condition: 'ok == true' });
    expect(model.edges[1]).toMatchObject({ label: 'yes', condition: 'ok == true' });
    model = setEdge(model, 'edge-2', { label: '', condition: '' });
    expect('label' in model.edges[1]!).toBe(false);
    expect('condition' in model.edges[1]!).toBe(false);
    const same = positioned();
    expect(setEdge(same, 'edge-2', {})).toBe(same);
    expect(setEdge(same, 'ghost', { label: 'x' })).toBe(same);
  });
});

describe('createHistory', () => {
  const m = (n: number): FlowModel => ({ version: 1, notation: 'flowchart', name: String(n), nodes: [], edges: [] });

  it('undoes and redoes in order', () => {
    const history = createHistory(m(0));
    history.push(m(1));
    history.push(m(2));
    expect(history.canUndo()).toBe(true);
    expect(history.canRedo()).toBe(false);
    expect(history.undo()?.name).toBe('1');
    expect(history.undo()?.name).toBe('0');
    expect(history.undo()).toBeNull();
    expect(history.redo()?.name).toBe('1');
    expect(history.canRedo()).toBe(true);
  });

  it('clears the redo branch when a new change is pushed', () => {
    const history = createHistory(m(0));
    history.push(m(1));
    history.undo();
    history.push(m(9));
    expect(history.canRedo()).toBe(false);
    expect(history.undo()?.name).toBe('0');
  });

  it('merges pushes that share a key into one step', () => {
    const history = createHistory(m(0));
    history.push(m(1), 'move:a');
    history.push(m(2), 'move:a');
    history.push(m(3), 'move:a');
    expect(history.undo()?.name).toBe('0');
    expect(history.canUndo()).toBe(false);
    history.redo();
    history.push(m(4), 'move:b');
    expect(history.undo()?.name).toBe('3');
  });

  it('does not merge after an undo', () => {
    const history = createHistory(m(0));
    history.push(m(1), 'k');
    history.push(m(2), 'k2');
    history.undo();
    history.push(m(3), 'k');
    expect(history.undo()?.name).toBe('1');
  });

  it('keeps at most the limit', () => {
    const history = createHistory(m(0), 3);
    for (let i = 1; i <= 10; i += 1) history.push(m(i));
    let steps = 0;
    while (history.undo()) steps += 1;
    expect(steps).toBe(3);
  });

  it('starts again from a model that did not come from the editor', () => {
    const history = createHistory(m(0));
    history.push(m(1));
    history.reset(m(7));
    expect(history.canUndo()).toBe(false);
    expect(history.current().name).toBe('7');
  });
});
