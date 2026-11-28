/** BPMN 2.0 XML reading and writing for the subset in spec/components/Bpmn.md. Uses the platform DOMParser; no dependency. */
import type { BpmnKind, FlowEdge, FlowModel, FlowNode, FlowParseError, FlowParseResult, FlowParseWarning } from './model';

export const BPMN_NAMESPACE = 'http://www.omg.org/spec/BPMN/20100524/MODEL';

/** XML element name to model kind. */
const READ_KIND: Record<string, BpmnKind> = {
  startEvent: 'startEvent',
  endEvent: 'endEvent',
  intermediateCatchEvent: 'intermediateEvent',
  intermediateThrowEvent: 'intermediateEvent',
  task: 'task',
  userTask: 'userTask',
  serviceTask: 'serviceTask',
  exclusiveGateway: 'exclusiveGateway',
  parallelGateway: 'parallelGateway',
  inclusiveGateway: 'inclusiveGateway'
};

/** Model kind to the element written. */
const WRITE_ELEMENT: Record<BpmnKind, string> = {
  startEvent: 'startEvent',
  endEvent: 'endEvent',
  intermediateEvent: 'intermediateCatchEvent',
  task: 'task',
  userTask: 'userTask',
  serviceTask: 'serviceTask',
  scriptTask: 'scriptTask',
  sendTask: 'sendTask',
  receiveTask: 'receiveTask',
  exclusiveGateway: 'exclusiveGateway',
  parallelGateway: 'parallelGateway',
  inclusiveGateway: 'inclusiveGateway'
};

/** Children of a process that carry no node of their own and are not worth a warning. */
const IGNORED = new Set(['documentation', 'extensionElements', 'incoming', 'outgoing', 'property']);

const fail = (code: FlowParseError['code'], extra: Partial<FlowParseError> = {}): FlowParseResult => ({
  model: null,
  errors: [{ code, ...extra }],
  warnings: []
});

const children = (element: Element) => Array.from(element.children).filter((child) => child.namespaceURI === BPMN_NAMESPACE);

const textOf = (element: Element, name: string) => {
  const child = children(element).find((node) => node.localName === name);
  const text = child?.textContent ?? '';
  return text === '' ? undefined : text;
};

/** Reads BPMN 2.0 XML. It never throws; what it does not support is reported in `warnings` and left out. */
export function parseBpmnXml(text: string): FlowParseResult {
  if (typeof DOMParser === 'undefined') return fail('xml-invalid', { detail: 'DOMParser' });
  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(text, 'application/xml');
  } catch {
    return fail('xml-invalid');
  }
  if (doc.getElementsByTagName('parsererror').length > 0 || !doc.documentElement) return fail('xml-invalid');

  const root = doc.documentElement;
  if (root.localName !== 'definitions' || root.namespaceURI !== BPMN_NAMESPACE) return fail('xml-root');

  const warnings: FlowParseWarning[] = [];
  const warn = (name: string) => warnings.push({ code: 'unsupported-element', name });
  for (const child of children(root)) {
    if (child.localName !== 'process' && !IGNORED.has(child.localName)) warn(child.localName);
  }

  const processes = children(root).filter((child) => child.localName === 'process');
  const process = processes[0];
  if (!process) return fail('xml-no-process');
  for (let index = 1; index < processes.length; index += 1) warn('process');

  const errors: FlowParseError[] = [];
  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];
  children(process).forEach((element, index) => {
    const name = element.localName;
    const path = `process/${name}[${index}]`;
    if (name === 'sequenceFlow') {
      const id = element.getAttribute('id');
      const from = element.getAttribute('sourceRef');
      const to = element.getAttribute('targetRef');
      if (!id) errors.push({ code: 'shape', path: `${path}@id` });
      if (!from) errors.push({ code: 'shape', path: `${path}@sourceRef` });
      if (!to) errors.push({ code: 'shape', path: `${path}@targetRef` });
      const edge: FlowEdge = { id: id ?? '', from: from ?? '', to: to ?? '' };
      const label = element.getAttribute('name');
      if (label) edge.label = label;
      const condition = textOf(element, 'conditionExpression');
      if (condition !== undefined) edge.condition = condition;
      edges.push(edge);
      return;
    }
    const kind = READ_KIND[name];
    if (!kind) {
      if (!IGNORED.has(name)) warn(name);
      return;
    }
    const id = element.getAttribute('id');
    if (!id) errors.push({ code: 'shape', path: `${path}@id` });
    const node: FlowNode = { id: id ?? '', kind, label: element.getAttribute('name') ?? '' };
    const description = textOf(element, 'documentation');
    if (description !== undefined) node.description = description;
    if (children(element).some((child) => child.localName === 'timerEventDefinition')) node.timer = true;
    nodes.push(node);
  });

  if (errors.length > 0) return { model: null, errors, warnings };
  const model: FlowModel = { version: 1, notation: 'bpmn', nodes, edges };
  const name = process.getAttribute('name');
  if (name) model.name = name;
  return { model, errors: [], warnings };
}

// eslint-disable-next-line no-control-regex
const INVALID_XML_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g;

const escapeXml = (value: string) =>
  value
    .replace(INVALID_XML_CHARS, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Writes a model of the BPMN notation as BPMN 2.0 XML, without the diagram interchange. Throws a TypeError for another notation. */
export function serializeBpmnXml(model: FlowModel): string {
  if (model.notation !== 'bpmn') throw new TypeError('serializeBpmnXml needs a model with the bpmn notation');
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<definitions xmlns="${BPMN_NAMESPACE}" id="Definitions_1" targetNamespace="https://forgekc.dev/bpmn">`,
    `  <process id="Process_1"${model.name ? ` name="${escapeXml(model.name)}"` : ''} isExecutable="false">`
  ];
  for (const node of model.nodes) {
    const element = WRITE_ELEMENT[node.kind as BpmnKind];
    if (!element) throw new TypeError(`serializeBpmnXml cannot write the kind ${String(node.kind)}`);
    const open = `<${element} id="${escapeXml(node.id)}"${node.label ? ` name="${escapeXml(node.label)}"` : ''}`;
    const inner = [
      node.description ? `<documentation>${escapeXml(node.description)}</documentation>` : '',
      node.timer ? '<timerEventDefinition/>' : ''
    ].join('');
    lines.push(inner ? `    ${open}>${inner}</${element}>` : `    ${open}/>`);
  }
  for (const edge of model.edges) {
    const open = `<sequenceFlow id="${escapeXml(edge.id)}" sourceRef="${escapeXml(edge.from)}" targetRef="${escapeXml(edge.to)}"${edge.label ? ` name="${escapeXml(edge.label)}"` : ''}`;
    lines.push(
      edge.condition
        ? `    ${open}><conditionExpression>${escapeXml(edge.condition)}</conditionExpression></sequenceFlow>`
        : `    ${open}/>`
    );
  }
  lines.push('  </process>', '</definitions>', '');
  return lines.join('\n');
}
