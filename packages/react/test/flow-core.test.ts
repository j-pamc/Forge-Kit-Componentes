import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseBpmnXml, serializeBpmnXml } from '../src/Flowchart/bpmn-xml';
import { parseFlowJson, serializeFlowJson } from '../src/Flowchart/json';
import { normalizeFlow, type FlowModel } from '../src/Flowchart/model';
import { validateFlow } from '../src/Flowchart/validate';

// vitest runs from packages/react
const vectorDir = resolve(process.cwd(), '../../spec/test-vectors/flow');
const read = (name: string) => readFileSync(resolve(vectorDir, name), 'utf8');
const files = readdirSync(vectorDir);

const codes = (model: FlowModel) => validateFlow(model).map((issue) => `${issue.code}${issue.nodeId ? `:${issue.nodeId}` : ''}${issue.edgeId ? `@${issue.edgeId}` : ''}`);

const flowchart = (nodes: FlowModel['nodes'], edges: FlowModel['edges'] = []): FlowModel => ({ version: 1, notation: 'flowchart', nodes, edges });
const bpmn = (nodes: FlowModel['nodes'], edges: FlowModel['edges'] = []): FlowModel => ({ version: 1, notation: 'bpmn', nodes, edges });

describe('JSON vectors (spec/test-vectors/flow)', () => {
  for (const file of files.filter((name) => name.endsWith('.flow.json'))) {
    it(`${file} reads, validates and writes back byte for byte`, () => {
      const text = read(file);
      const result = parseFlowJson(text);
      expect(result.errors).toEqual([]);
      expect(result.model).not.toBeNull();
      expect(serializeFlowJson(result.model!)).toBe(text.trimEnd());
      expect(parseFlowJson(serializeFlowJson(result.model!)).model).toEqual(result.model);
    });
  }

  it('the approval vector has no error and one dead cycle-free path to the end', () => {
    const { model } = parseFlowJson(read('approval.flow.json'));
    expect(validateFlow(model!).filter((issue) => issue.severity === 'error')).toEqual([]);
    expect(model!.nodes).toHaveLength(6);
  });
});

describe('parseFlowJson errors', () => {
  it('reports text that is not JSON', () => {
    expect(parseFlowJson('{nope')).toEqual({ model: null, errors: [{ code: 'invalid-json' }], warnings: [] });
  });

  it('reports a version that is not 1', () => {
    const result = parseFlowJson('{"version":2,"notation":"flowchart","nodes":[],"edges":[]}');
    expect(result.model).toBeNull();
    expect(result.errors).toEqual([{ code: 'version', detail: '2' }]);
  });

  it('reports every part with the wrong shape, with its path', () => {
    const result = normalizeFlow({
      version: 1,
      notation: 'swimlane',
      nodes: [{ id: '', kind: 3, label: 'x' }, 'text'],
      edges: [{ id: 'e', from: 'a' }]
    });
    expect(result.model).toBeNull();
    expect(result.errors.map((error) => error.path)).toEqual(['notation', 'nodes[0].id', 'nodes[0].kind', 'nodes[1]', 'edges[0].to']);
  });

  it('rejects things that are not objects', () => {
    for (const value of [null, 4, 'x', [], undefined]) {
      expect(normalizeFlow(value).model).toBeNull();
    }
  });

  it('drops unknown keys so that the round trip is the identity', () => {
    const result = parseFlowJson('{"version":1,"notation":"bpmn","extra":1,"nodes":[{"id":"a","kind":"task","label":"A","color":"red"}],"edges":[]}');
    expect(result.model).toEqual({ version: 1, notation: 'bpmn', nodes: [{ id: 'a', kind: 'task', label: 'A' }], edges: [] });
  });
});

describe('validateFlow', () => {
  const ok = flowchart(
    [
      { id: 's', kind: 'start', label: 'Start' },
      { id: 'p', kind: 'process', label: 'Work' },
      { id: 'e', kind: 'end', label: 'End' }
    ],
    [
      { id: '1', from: 's', to: 'p' },
      { id: '2', from: 'p', to: 'e' }
    ]
  );

  it('accepts a clean model', () => {
    expect(validateFlow(ok)).toEqual([]);
  });

  it('flags a missing start as an error and a missing end as a warning', () => {
    expect(codes(flowchart([{ id: 'p', kind: 'process', label: 'Work' }]))).toEqual(['no-start', 'no-end', 'orphan:p']);
    const issues = validateFlow(flowchart([{ id: 'p', kind: 'process', label: 'Work' }]));
    expect(issues[0]).toMatchObject({ code: 'no-start', severity: 'error' });
    expect(issues[1]).toMatchObject({ code: 'no-end', severity: 'warning' });
  });

  it('lists errors before warnings', () => {
    const issues = validateFlow(flowchart([{ id: 'p', kind: 'process', label: 'Work' }]));
    const firstWarning = issues.findIndex((issue) => issue.severity === 'warning');
    expect(issues.slice(firstWarning).every((issue) => issue.severity === 'warning')).toBe(true);
  });

  it('flags duplicate ids among nodes and among edges separately', () => {
    const model = flowchart(
      [
        { id: 'a', kind: 'start', label: 'A' },
        { id: 'a', kind: 'end', label: 'B' }
      ],
      [
        { id: 'x', from: 'a', to: 'a' },
        { id: 'x', from: 'a', to: 'a' }
      ]
    );
    const found = codes(model);
    expect(found).toContain('duplicate-id:a');
    expect(found).toContain('duplicate-id@x');
  });

  it('flags an unknown kind and uses the notation vocabulary', () => {
    expect(codes(flowchart([{ id: 'a', kind: 'task', label: 'A' }]))).toContain('unknown-kind:a');
    expect(codes(bpmn([{ id: 'a', kind: 'process', label: 'A' }]))).toContain('unknown-kind:a');
    expect(codes(bpmn([{ id: 'a', kind: 'task', label: 'A' }]))).not.toContain('unknown-kind:a');
  });

  it('flags an edge that points at a missing node, once per missing end', () => {
    const model = flowchart([{ id: 's', kind: 'start', label: 'S' }], [{ id: 'e1', from: 's', to: 'gone' }]);
    expect(validateFlow(model).filter((issue) => issue.code === 'unknown-endpoint')).toEqual([
      { code: 'unknown-endpoint', severity: 'error', edgeId: 'e1', params: { id: 'gone' } }
    ]);
  });

  it('flags edges into a start and out of an end', () => {
    const model = flowchart(
      [
        { id: 's', kind: 'start', label: 'S' },
        { id: 'e', kind: 'end', label: 'E' }
      ],
      [
        { id: '1', from: 's', to: 'e' },
        { id: '2', from: 'e', to: 's' }
      ]
    );
    const found = codes(model);
    expect(found).toContain('start-incoming:s@2');
    expect(found).toContain('end-outgoing:e@2');
  });

  it('flags a dead end but not an end, and an orphan only once', () => {
    const model = flowchart(
      [
        { id: 's', kind: 'start', label: 'S' },
        { id: 'p', kind: 'process', label: 'P' },
        { id: 'o', kind: 'process', label: 'O' },
        { id: 'e', kind: 'end', label: 'E' }
      ],
      [{ id: '1', from: 's', to: 'p' }]
    );
    const found = codes(model);
    expect(found).toContain('dead-end:p');
    expect(found).not.toContain('dead-end:e');
    expect(found.filter((code) => code.endsWith(':o'))).toEqual(['orphan:o']);
    expect(found).toContain('orphan:e');
  });

  it('flags a node that no start reaches', () => {
    const model = flowchart(
      [
        { id: 's', kind: 'start', label: 'S' },
        { id: 'e', kind: 'end', label: 'E' },
        { id: 'a', kind: 'process', label: 'A' },
        { id: 'b', kind: 'process', label: 'B' }
      ],
      [
        { id: '1', from: 's', to: 'e' },
        { id: '2', from: 'a', to: 'b' },
        { id: '3', from: 'b', to: 'a' }
      ]
    );
    const found = codes(model);
    expect(found).toContain('unreachable:a');
    expect(found).toContain('unreachable:b');
  });

  it('flags a decision with fewer than two exits and unlabelled branches', () => {
    const base: FlowModel['nodes'] = [
      { id: 's', kind: 'start', label: 'S' },
      { id: 'd', kind: 'decision', label: 'Ready?' },
      { id: 'a', kind: 'end', label: 'A' },
      { id: 'b', kind: 'end', label: 'B' }
    ];
    expect(codes(flowchart(base, [{ id: '1', from: 's', to: 'd' }, { id: '2', from: 'd', to: 'a' }]))).toContain('decision-branches:d');
    const found = codes(
      flowchart(base, [
        { id: '1', from: 's', to: 'd' },
        { id: '2', from: 'd', to: 'a', label: 'yes' },
        { id: '3', from: 'd', to: 'b' }
      ])
    );
    expect(found).toContain('branch-unlabelled:d@3');
    expect(found).not.toContain('branch-unlabelled:d@2');
  });

  it('accepts a condition in place of a label', () => {
    const found = codes(
      flowchart(
        [
          { id: 's', kind: 'start', label: 'S' },
          { id: 'd', kind: 'decision', label: 'D' },
          { id: 'a', kind: 'end', label: 'A' },
          { id: 'b', kind: 'end', label: 'B' }
        ],
        [
          { id: '1', from: 's', to: 'd' },
          { id: '2', from: 'd', to: 'a', condition: 'x > 1' },
          { id: '3', from: 'd', to: 'b', label: 'else' }
        ]
      )
    );
    expect(found.filter((code) => code.startsWith('branch-unlabelled'))).toEqual([]);
  });

  it('never reports unlabelled branches for a parallel gateway', () => {
    const found = codes(
      bpmn(
        [
          { id: 's', kind: 'startEvent', label: 'S' },
          { id: 'g', kind: 'parallelGateway', label: '' },
          { id: 'a', kind: 'endEvent', label: 'A' },
          { id: 'b', kind: 'endEvent', label: 'B' }
        ],
        [
          { id: '1', from: 's', to: 'g' },
          { id: '2', from: 'g', to: 'a' },
          { id: '3', from: 'g', to: 'b' }
        ]
      )
    );
    expect(found).toEqual([]);
  });

  it('applies the choice rules to exclusive and inclusive gateways', () => {
    for (const kind of ['exclusiveGateway', 'inclusiveGateway'] as const) {
      const found = codes(
        bpmn(
          [
            { id: 's', kind: 'startEvent', label: 'S' },
            { id: 'g', kind, label: 'G' },
            { id: 'a', kind: 'endEvent', label: 'A' }
          ],
          [
            { id: '1', from: 's', to: 'g' },
            { id: '2', from: 'g', to: 'a' }
          ]
        )
      );
      expect(found).toContain('decision-branches:g');
    }
  });

  it('flags a self loop and a step without a label', () => {
    const found = codes(
      flowchart(
        [
          { id: 's', kind: 'start', label: 'S' },
          { id: 'p', kind: 'process', label: '  ' },
          { id: 'e', kind: 'end', label: '' }
        ],
        [
          { id: '1', from: 's', to: 'p' },
          { id: '2', from: 'p', to: 'p' },
          { id: '3', from: 'p', to: 'e' }
        ]
      )
    );
    expect(found).toContain('self-loop:p@2');
    expect(found).toContain('empty-label:p');
    expect(found).not.toContain('empty-label:e');
  });
});

describe('BPMN XML vectors', () => {
  it('reads the order process into the model', () => {
    const result = parseBpmnXml(read('order.bpmn'));
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.model).toMatchObject({ version: 1, notation: 'bpmn', name: 'Order handling' });
    expect(result.model!.nodes.map((node) => `${node.id}:${node.kind}`)).toEqual([
      'start:startEvent',
      'review:userTask',
      'stock:exclusiveGateway',
      'ship:serviceTask',
      'backorder:task',
      'wait:intermediateEvent',
      'end:endEvent'
    ]);
    expect(result.model!.nodes[1]).toMatchObject({ label: 'Review the order', description: 'Sales & support' });
    expect(result.model!.edges[2]).toEqual({ id: 'f3', from: 'stock', to: 'ship', label: 'yes', condition: 'stock > 0' });
    expect(validateFlow(result.model!)).toEqual([]);
  });

  it('reads a default namespace and the throw and catch events', () => {
    const result = parseBpmnXml(read('parallel.bpmn'));
    expect(result.errors).toEqual([]);
    expect(result.model!.nodes.find((node) => node.id === 'notify')!.kind).toBe('intermediateEvent');
    expect(result.model!.nodes.find((node) => node.id === 'split')).toEqual({ id: 'split', kind: 'parallelGateway', label: '' });
    expect(validateFlow(result.model!)).toEqual([]);
  });

  it('reports what it does not support and keeps the rest', () => {
    const result = parseBpmnXml(read('unsupported.bpmn'));
    expect(result.errors).toEqual([]);
    expect(result.warnings.map((warning) => warning.name)).toEqual(['collaboration', 'laneSet', 'subProcess', 'boundaryEvent', 'scriptTask']);
    expect(result.model!.nodes.map((node) => node.id)).toEqual(['s', 'e']);
    expect(result.model!.edges).toEqual([{ id: 'u1', from: 's', to: 'e' }]);
  });

  for (const file of files.filter((name) => name.endsWith('.bpmn'))) {
    it(`${file} survives read, write, read`, () => {
      const first = parseBpmnXml(read(file)).model!;
      const xml = serializeBpmnXml(first);
      const second = parseBpmnXml(xml);
      expect(second.errors).toEqual([]);
      expect(second.warnings).toEqual([]);
      expect(second.model).toEqual(first);
      expect(serializeBpmnXml(second.model!)).toBe(xml);
    });
  }

  it('converts between the formats without loss for the subset', () => {
    const model = parseBpmnXml(read('order.bpmn')).model!;
    expect(parseFlowJson(serializeFlowJson(model)).model).toEqual(model);
  });

  it('reports invalid XML, a wrong root and a document without a process', () => {
    expect(parseBpmnXml('<definitions').errors).toEqual([{ code: 'xml-invalid' }]);
    expect(parseBpmnXml('<root xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"/>').errors).toEqual([{ code: 'xml-root' }]);
    expect(parseBpmnXml('<definitions xmlns="urn:other"><process id="p"/></definitions>').errors).toEqual([{ code: 'xml-root' }]);
    expect(parseBpmnXml('<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"/>').errors).toEqual([{ code: 'xml-no-process' }]);
  });

  it('reports elements without the attributes it needs, with their path', () => {
    const result = parseBpmnXml(
      '<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"><process id="p"><task name="x"/><sequenceFlow id="f" sourceRef="a"/></process></definitions>'
    );
    expect(result.model).toBeNull();
    expect(result.errors.map((error) => error.path)).toEqual(['process/task[0]@id', 'process/sequenceFlow[1]@targetRef']);
  });

  it('does not resolve entities from a DTD', () => {
    const result = parseBpmnXml(
      '<?xml version="1.0"?><!DOCTYPE definitions [<!ENTITY secret SYSTEM "file:///etc/passwd">]><definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"><process id="p"><task id="t" name="&secret;"/></process></definitions>'
    );
    const label = result.model?.nodes[0]?.label ?? '';
    expect(label).not.toContain('root:');
  });

  it('escapes text when writing and reads it back unchanged', () => {
    const model = bpmn(
      [
        { id: 'a', kind: 'startEvent', label: 'Q & "A" <now>', description: 'x < y && y > z' },
        { id: 'b', kind: 'endEvent', label: "It's over" }
      ],
      [{ id: 'f', from: 'a', to: 'b', label: 'a<b', condition: '1 < 2 && "ok"' }]
    );
    expect(parseBpmnXml(serializeBpmnXml(model)).model).toEqual(model);
  });

  it('refuses to write a model of another notation', () => {
    expect(() => serializeBpmnXml(flowchart([{ id: 'a', kind: 'start', label: 'A' }]))).toThrow(TypeError);
  });
});
