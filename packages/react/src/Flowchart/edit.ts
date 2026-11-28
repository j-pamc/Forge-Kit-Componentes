/** Pure editing operations and history for a flow model: no React, no DOM (spec: spec/components/FlowEditor.md, section 3). */
import { computeGeometry } from '../Diagram/layout';
import { isEndKind, isStartKind, kindsOf, type FlowKind, type FlowModel, type FlowNode } from './model';

/** Same size as the Diagram default, so positions written here match what the canvas draws. */
export const NODE_WIDTH = 160;
export const NODE_HEIGHT = 56;
/** Space left between a new node and the one above it. */
const ROW_GAP = 56;

/** Gives every node without a position the one the layered layout would give; the others stay where they are. */
export function placeNodes(model: FlowModel): FlowModel {
  if (model.nodes.every((node) => node.x !== undefined && node.y !== undefined)) return model;
  const geometry = computeGeometry(
    model.nodes.map((node) => ({ id: node.id, label: node.label })),
    model.edges.map((edge) => ({ from: edge.from, to: edge.to })),
    { layout: 'layered', direction: 'down', nodeWidth: NODE_WIDTH, nodeHeight: NODE_HEIGHT }
  );
  return {
    ...model,
    nodes: model.nodes.map((node) => {
      if (node.x !== undefined && node.y !== undefined) return node;
      const at = geometry.positions[node.id] ?? { x: 0, y: 0 };
      return { ...node, x: Math.round(at.x), y: Math.round(at.y) };
    })
  };
}

const smallestFree = (prefix: string, used: Set<string>) => {
  let n = 1;
  while (used.has(`${prefix}-${n}`)) n += 1;
  return `${prefix}-${n}`;
};

export interface AddNodeOptions {
  label?: string;
  x?: number;
  y?: number;
}

/** Adds a node of the given kind, below the lowest one unless a position is given. A kind outside the notation changes nothing. */
export function addNode(model: FlowModel, kind: FlowKind, options: AddNodeOptions = {}): { model: FlowModel; id: string } {
  if (!kindsOf(model.notation).includes(kind)) return { model, id: '' };
  const placed = placeNodes(model);
  const id = smallestFree(kind, new Set(placed.nodes.map((node) => node.id)));
  const lowest = placed.nodes.reduce<FlowNode | null>((best, node) => (best === null || (node.y ?? 0) > (best.y ?? 0) ? node : best), null);
  const node: FlowNode = {
    id,
    kind,
    label: options.label ?? kind,
    x: Math.round(options.x ?? lowest?.x ?? 0),
    y: Math.round(options.y ?? (lowest ? (lowest.y ?? 0) + NODE_HEIGHT + ROW_GAP : 0))
  };
  return { model: { ...placed, nodes: [...placed.nodes, node] }, id };
}

/** Moves a node to whole units; the same model when it is already there or does not exist. */
export function moveNode(model: FlowModel, id: string, x: number, y: number): FlowModel {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const index = model.nodes.findIndex((node) => node.id === id);
  if (index < 0 || (model.nodes[index]!.x === rx && model.nodes[index]!.y === ry)) return model;
  const nodes = model.nodes.slice();
  nodes[index] = { ...nodes[index]!, x: rx, y: ry };
  return { ...model, nodes };
}

export interface NodePatch {
  label?: string;
  description?: string;
  kind?: FlowKind;
}

/** Changes the label, description or kind of a node. An empty description removes the key; a kind outside the notation is ignored. */
export function setNode(model: FlowModel, id: string, patch: NodePatch): FlowModel {
  const index = model.nodes.findIndex((node) => node.id === id);
  if (index < 0) return model;
  const current = model.nodes[index]!;
  const next: FlowNode = { ...current };
  if (patch.label !== undefined) next.label = patch.label;
  if (patch.description !== undefined) {
    if (patch.description === '') delete next.description;
    else next.description = patch.description;
  }
  if (patch.kind !== undefined && kindsOf(model.notation).includes(patch.kind)) next.kind = patch.kind;
  const same =
    next.label === current.label && next.description === current.description && next.kind === current.kind;
  if (same) return model;
  const nodes = model.nodes.slice();
  nodes[index] = next;
  return { ...model, nodes };
}

/** Removes a node and every edge that touches it. */
export function removeNode(model: FlowModel, id: string): FlowModel {
  if (!model.nodes.some((node) => node.id === id)) return model;
  return {
    ...model,
    nodes: model.nodes.filter((node) => node.id !== id),
    edges: model.edges.filter((edge) => edge.from !== id && edge.to !== id)
  };
}

/**
 * Adds an edge. Refused (the same model and an empty id) for a missing endpoint, a pair that is already connected, an edge out of
 * an end and an edge into a start. A self loop is allowed; validation warns about it.
 */
export function connect(model: FlowModel, from: string, to: string): { model: FlowModel; id: string } {
  const source = model.nodes.find((node) => node.id === from);
  const target = model.nodes.find((node) => node.id === to);
  if (!source || !target) return { model, id: '' };
  if (model.edges.some((edge) => edge.from === from && edge.to === to)) return { model, id: '' };
  if (isEndKind(source.kind) || isStartKind(target.kind)) return { model, id: '' };
  const id = smallestFree('edge', new Set(model.edges.map((edge) => edge.id)));
  return { model: { ...model, edges: [...model.edges, { id, from, to }] }, id };
}

export interface EdgePatch {
  label?: string;
  condition?: string;
}

/** Changes the label or the condition of an edge; an empty text removes the key. */
export function setEdge(model: FlowModel, id: string, patch: EdgePatch): FlowModel {
  const index = model.edges.findIndex((edge) => edge.id === id);
  if (index < 0) return model;
  const current = model.edges[index]!;
  const next = { ...current };
  for (const key of ['label', 'condition'] as const) {
    const value = patch[key];
    if (value === undefined) continue;
    if (value === '') delete next[key];
    else next[key] = value;
  }
  if (next.label === current.label && next.condition === current.condition) return model;
  const edges = model.edges.slice();
  edges[index] = next;
  return { ...model, edges };
}

/** Removes one edge. */
export function removeEdge(model: FlowModel, id: string): FlowModel {
  if (!model.edges.some((edge) => edge.id === id)) return model;
  return { ...model, edges: model.edges.filter((edge) => edge.id !== id) };
}

export interface History {
  /** Records a change; a repeated key replaces the last step instead of adding one (a drag is one step). */
  push(model: FlowModel, key?: string): void;
  /** The model before the last step, or null. */
  undo(): FlowModel | null;
  /** The model after the step that was undone, or null. */
  redo(): FlowModel | null;
  canUndo(): boolean;
  canRedo(): boolean;
  /** Starts again from a model that did not come from the editor. */
  reset(model: FlowModel): void;
  current(): FlowModel;
}

/** Undo and redo over whole models; at most `limit` steps back. */
export function createHistory(initial: FlowModel, limit = 100): History {
  let stack: Array<{ model: FlowModel; key?: string }> = [{ model: initial }];
  let index = 0;
  return {
    push(model, key) {
      const top = stack[index]!;
      if (key !== undefined && top.key === key && index === stack.length - 1 && index > 0) {
        stack[index] = { model, key };
        return;
      }
      stack = [...stack.slice(0, index + 1), { model, key }];
      if (stack.length > limit + 1) stack = stack.slice(stack.length - (limit + 1));
      index = stack.length - 1;
    },
    undo() {
      if (index === 0) return null;
      index -= 1;
      return stack[index]!.model;
    },
    redo() {
      if (index >= stack.length - 1) return null;
      index += 1;
      return stack[index]!.model;
    },
    canUndo: () => index > 0,
    canRedo: () => index < stack.length - 1,
    reset(model) {
      stack = [{ model }];
      index = 0;
    },
    current: () => stack[index]!.model
  };
}
