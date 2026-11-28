# Spec: Bpmn

- Tier: C · configKey: `components.defaults.Bpmn`
- Spec source: Flowchart (spec/components/Flowchart.md); OMG BPMN 2.0 as a description of the vocabulary (no code consulted); WCAG 1.4.1, 1.1.1, 2.1.1
- Status: approved for implementation (2026-11-17), read mode only (V4a)
- Contract: `packages/react/src/Bpmn/component.json`
- Entry: `@forgekc/react/diagrams` (ADR-0006)
- Primitives: GraphLayout (P19), PanZoom (P18), through Diagram and Flowchart

## 1. Purpose

A process drawn from BPMN 2.0 XML or from the shared model, for reading and for exchange. It supports a subset and says so: it is not a general BPMN viewer.

## 2. Supported subset

Elements: `startEvent`, `endEvent`, `intermediateCatchEvent` and `intermediateThrowEvent` (both read as `intermediateEvent`), `task`, `userTask`, `serviceTask`, `exclusiveGateway`, `parallelGateway`, `inclusiveGateway`, `sequenceFlow` (with `name` and `conditionExpression` kept as text) and the `process` that holds them. `definitions` is the root.

Not supported in V4a, and reported (never silently dropped): `subProcess`, `callActivity`, `boundaryEvent`, `eventBasedGateway`, `complexGateway`, `participant`/`collaboration`/`lane`, `messageFlow`, `dataObject`, `textAnnotation`, `association`. Each is reported as a warning `unsupported-element` with the element name and the model is built from what is supported. The diagram interchange (`bpmndi`) is ignored in V4a (the layout is automatic); it is not an error.

## 3. Props

As Flowchart, with `xml?: string` (a BPMN 2.0 document) next to `model` and `json`. Priority: `model`, then `xml`, then `json`. `DOMParser` is a browser API, so `xml` is read after mounting: on the server and in the first client render the component is an empty container with `aria-busy="true"` (no hydration mismatch), and `model` or `json` render on the server. `label` defaults to the registry text `Process`.

## 4. Pure functions

`parseBpmnXml(text) → { model, errors, warnings }` · `serializeBpmnXml(model) → string`.

- Reading uses the browser's `DOMParser` with `application/xml`; no dependency. A `parsererror`, a root that is not `definitions`, a missing `process` or a document without a namespace-correct BPMN model is an error with a code (`xml-invalid`, `xml-root`, `xml-no-process`). External entities and DTDs are never resolved (the platform parser does not).
- Elements are matched by local name, so `bpmn:task`, `bpmn2:task` and a default namespace all read the same. The BPMN 2.0 namespace is required (`http://www.omg.org/spec/BPMN/20100524/MODEL`); other namespaces are ignored.
- `serializeBpmnXml` writes `definitions` with the model namespace, one `process` (id `Process_1`, `isExecutable="false"`) and its elements, escaping text; it never writes `bpmndi`.
- Round trip: `parseBpmnXml(serializeBpmnXml(model)).model` equals `model` for every `.bpmn` vector in `spec/test-vectors/flow/`, and `serialize(parse(xml))` followed by `parse` equals `parse(xml)` for every XML vector.

## 5. Behaviour (testable rules)

1. Shapes: events are ellipses (the label fits; the real notation uses circles, said in the docs), tasks rounded boxes with the kind as a glyph (`U` user, `S` service), gateways diamonds with `×` exclusive, `+` parallel, `○` inclusive. Start events have a thin border, intermediate a double, end a thick one (`data-fkc-kind`), and the kind is in the node name.
2. The rest is Flowchart (validation with the BPMN rules below, execution, panel, hidden list).
3. Validation uses the Flowchart codes with these differences: `start` is `startEvent`, `end` is `endEvent`, `decision-branches` and `branch-unlabelled` apply to `exclusiveGateway` and `inclusiveGateway`, a `parallelGateway` is never reported for unlabelled branches, and `unknown-kind` lists the kind.
4. Reading warnings from section 2 are shown in the same panel with severity `warning`.

## 6. A11y

As Flowchart; the hidden list reads `Approve, user task, Done, leads to Pay`.

## 7. Not built (V4a)

Everything in section 2 under "not supported", the diagram interchange, editing (V4b), running (V4c), BPMN 2.0 schema validation, conformance with other tools' files (tested only with the vectors in `spec/test-vectors/flow/`, which are written for this project).

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-17",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/", "https://www.omg.org/spec/BPMN/2.0/ (vocabulary only)"],
  "assistedBy": null
}
```
