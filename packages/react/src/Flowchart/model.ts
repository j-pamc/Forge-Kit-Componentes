/** The model shared by Flowchart and Bpmn: pure types and checks, no React and no DOM (spec: spec/components/Flowchart.md). */

export const FLOWCHART_KINDS = ['start', 'end', 'process', 'decision', 'io', 'subprocess', 'connector'] as const;
export const BPMN_KINDS = [
  'startEvent',
  'endEvent',
  'intermediateEvent',
  'task',
  'userTask',
  'serviceTask',
  'scriptTask',
  'sendTask',
  'receiveTask',
  'exclusiveGateway',
  'parallelGateway',
  'inclusiveGateway'
] as const;

export type FlowchartKind = (typeof FLOWCHART_KINDS)[number];
export type BpmnKind = (typeof BPMN_KINDS)[number];
export type FlowKind = FlowchartKind | BpmnKind;
export type FlowNotation = 'flowchart' | 'bpmn';

export interface FlowNode {
  /** Unique among the nodes. */
  id: string;
  /** What the node is; the vocabulary depends on the notation. */
  kind: FlowKind;
  /** Visible name. */
  label: string;
  /** Supporting text. */
  description?: string;
  /** Kept by the JSON format; the layout ignores it in V4a. */
  x?: number;
  /** Kept by the JSON format; the layout ignores it in V4a. */
  y?: number;
  /** The event is a timer event and is drawn with a clock. */
  timer?: boolean;
}

export interface FlowEdge {
  /** Unique among the edges. */
  id: string;
  /** Id of the source node. */
  from: string;
  /** Id of the target node. */
  to: string;
  /** Text drawn on the line. */
  label?: string;
  /** Condition of the branch, kept as text and never evaluated. */
  condition?: string;
}

export interface FlowModel {
  version: 1;
  notation: FlowNotation;
  name?: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export type FlowExecutionState = 'pending' | 'active' | 'done' | 'failed';

export interface FlowExecution {
  /** State of each node by id. */
  nodes?: Record<string, FlowExecutionState>;
  /** State of each edge by id. */
  edges?: Record<string, FlowExecutionState>;
}

export type FlowParseErrorCode =
  | 'invalid-json'
  | 'shape'
  | 'version'
  | 'xml-invalid'
  | 'xml-root'
  | 'xml-no-process'
  | 'no-source';

export interface FlowParseError {
  code: FlowParseErrorCode;
  /** Where in the document the problem is, when known. */
  path?: string;
  /** Extra value for the message (a version, for instance). */
  detail?: string;
}

export interface FlowParseWarning {
  code: 'unsupported-element';
  /** Local name of the element that was left out. */
  name: string;
}

export interface FlowParseResult {
  model: FlowModel | null;
  errors: FlowParseError[];
  warnings: FlowParseWarning[];
}

export const kindsOf = (notation: FlowNotation): readonly string[] => (notation === 'bpmn' ? BPMN_KINDS : FLOWCHART_KINDS);

export const isStartKind = (kind: string) => kind === 'start' || kind === 'startEvent';
export const isEndKind = (kind: string) => kind === 'end' || kind === 'endEvent';
/** Kinds whose outgoing branches must be told apart (a parallel gateway takes them all). */
export const isChoiceKind = (kind: string) => kind === 'decision' || kind === 'exclusiveGateway' || kind === 'inclusiveGateway';
/** Kinds that name a piece of work and so need a label. */
export const isStepKind = (kind: string) =>
  kind === 'process' ||
  kind === 'io' ||
  kind === 'subprocess' ||
  kind === 'task' ||
  kind === 'userTask' ||
  kind === 'serviceTask' ||
  kind === 'scriptTask' ||
  kind === 'sendTask' ||
  kind === 'receiveTask';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/**
 * Reads an unknown value into a model. It never throws and never guesses: any part with the wrong shape is an error with its
 * path and the result has no model. Unknown extra keys are dropped so that serialising and reading again is the identity.
 */
export function normalizeFlow(input: unknown): FlowParseResult {
  const errors: FlowParseError[] = [];
  const shape = (path: string) => errors.push({ code: 'shape', path });

  if (!isRecord(input)) {
    return { model: null, errors: [{ code: 'shape', path: '' }], warnings: [] };
  }
  if (input.version !== 1) {
    errors.push({ code: 'version', detail: String(input.version) });
  }
  const notation = input.notation;
  if (notation !== 'flowchart' && notation !== 'bpmn') shape('notation');
  if (input.name !== undefined && typeof input.name !== 'string') shape('name');

  const nodes: FlowNode[] = [];
  if (!Array.isArray(input.nodes)) {
    shape('nodes');
  } else {
    input.nodes.forEach((raw, index) => {
      const path = `nodes[${index}]`;
      if (!isRecord(raw)) return shape(path);
      if (typeof raw.id !== 'string' || raw.id === '') shape(`${path}.id`);
      if (typeof raw.kind !== 'string') shape(`${path}.kind`);
      if (typeof raw.label !== 'string') shape(`${path}.label`);
      if (raw.description !== undefined && typeof raw.description !== 'string') shape(`${path}.description`);
      if (raw.x !== undefined && !isFiniteNumber(raw.x)) shape(`${path}.x`);
      if (raw.y !== undefined && !isFiniteNumber(raw.y)) shape(`${path}.y`);
      if (raw.timer !== undefined && typeof raw.timer !== 'boolean') shape(`${path}.timer`);
      const node: FlowNode = { id: String(raw.id), kind: raw.kind as FlowKind, label: String(raw.label ?? '') };
      if (typeof raw.description === 'string') node.description = raw.description;
      if (isFiniteNumber(raw.x)) node.x = raw.x;
      if (isFiniteNumber(raw.y)) node.y = raw.y;
      if (raw.timer === true) node.timer = true;
      nodes.push(node);
    });
  }

  const edges: FlowEdge[] = [];
  if (!Array.isArray(input.edges)) {
    shape('edges');
  } else {
    input.edges.forEach((raw, index) => {
      const path = `edges[${index}]`;
      if (!isRecord(raw)) return shape(path);
      if (typeof raw.id !== 'string' || raw.id === '') shape(`${path}.id`);
      if (typeof raw.from !== 'string') shape(`${path}.from`);
      if (typeof raw.to !== 'string') shape(`${path}.to`);
      if (raw.label !== undefined && typeof raw.label !== 'string') shape(`${path}.label`);
      if (raw.condition !== undefined && typeof raw.condition !== 'string') shape(`${path}.condition`);
      const edge: FlowEdge = { id: String(raw.id), from: String(raw.from), to: String(raw.to) };
      if (typeof raw.label === 'string') edge.label = raw.label;
      if (typeof raw.condition === 'string') edge.condition = raw.condition;
      edges.push(edge);
    });
  }

  if (errors.length > 0) return { model: null, errors, warnings: [] };
  const model: FlowModel = { version: 1, notation: notation as FlowNotation, nodes, edges };
  if (typeof input.name === 'string') model.name = input.name;
  return { model, errors: [], warnings: [] };
}
