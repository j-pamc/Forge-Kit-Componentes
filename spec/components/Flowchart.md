# Spec: Flowchart

- Tier: C · configKey: `components.defaults.Flowchart`
- Spec source: Diagram (spec/components/Diagram.md); WCAG 1.4.1 (state never by colour alone), 1.1.1, 2.1.1, 4.1.3 (validation status)
- Status: approved for implementation (2026-11-17), read mode only (V4a)
- Contract: `packages/react/src/Flowchart/component.json`
- Entry: `@forgekc/react/diagrams` (ADR-0006)
- Primitives: GraphLayout (P19), PanZoom (P18), through Diagram

## 1. Purpose

A flowchart drawn from a model: start and end, steps, decisions, input and output, sub-processes and connectors, with a validation panel and the state of a run shown on the nodes. Read mode: the model is not edited here (editing is V4b, simulation V4c).

## 2. Model (the contract shared with Bpmn)

```ts
interface FlowModel {
  version: 1;
  notation: 'flowchart' | 'bpmn';
  name?: string;
  nodes: FlowNode[];   // { id, kind, label, description?, x?, y? }
  edges: FlowEdge[];   // { id, from, to, label?, condition? }
}
```

- Flowchart kinds: `start`, `end`, `process`, `decision`, `io`, `subprocess`, `connector`.
- BPMN kinds (see Bpmn.md): `startEvent`, `endEvent`, `intermediateEvent`, `task`, `userTask`, `serviceTask`, `exclusiveGateway`, `parallelGateway`, `inclusiveGateway`.
- `id` is a non-empty string, unique among nodes and, separately, among edges. `x` and `y` are kept by the JSON format but ignored by the layout in V4a.

## 3. Props

`model?: FlowModel` · `json?: string` (a document in the JSON format) · `label?: string` · `execution?: FlowExecution` (`{ nodes?: Record<id, state>, edges?: Record<id, state> }`, state is `pending | active | done | failed`) · `validate?: boolean` (default true) · `onSelect?: (id: string) => void` · `onIssues?: (issues: FlowIssue[]) => void` · plus `direction`, `minimap`, `export`, `height` and `texts` as Diagram. `model` wins over `json`.

## 4. Pure functions (no React, tested alone)

`parseFlowJson(text) → { model, errors, warnings }` · `serializeFlowJson(model) → string` · `validateFlow(model) → FlowIssue[]` · `normalizeFlow(input) → { model, errors, warnings }`. The Bpmn spec adds the XML pair.

- Parsing never throws: a document that cannot be read gives `model: null` and a list of errors (`{ code, path?, detail? }`; the component turns the code into text), never a partial guess.
- `serializeFlowJson` is stable (fixed key order, two spaces) so `parse → serialize → parse` is the identity on the model (round-trip vectors in `spec/test-vectors/flow/`).

## 5. Validation (FlowIssue)

`{ code, severity: 'error' | 'warning', nodeId?, edgeId?, params? }`; the component builds the text from the registry (`flowchart.issue<Code>`), so the pure function stays free of language. Codes:

| Code | Severity | Rule |
|---|---|---|
| `duplicate-id` | error | two nodes (or two edges) share an id |
| `unknown-kind` | error | the kind is not in the notation |
| `unknown-endpoint` | error | an edge points at a missing node |
| `no-start` | error | the model has no start node |
| `no-end` | warning | the model has no end node |
| `start-incoming` | warning | an edge enters a start |
| `end-outgoing` | warning | an edge leaves an end |
| `dead-end` | warning | a node that is not an end has no outgoing edge |
| `orphan` | warning | a node has no edge at all |
| `unreachable` | warning | a node cannot be reached from any start |
| `decision-branches` | warning | a decision has fewer than two outgoing edges |
| `branch-unlabelled` | warning | a decision with two or more outgoing edges has one without label or condition |
| `self-loop` | warning | an edge from a node to itself |
| `empty-label` | warning | a step has an empty label |

Issues are ordered by severity, then by the order of the rules in the table.

## 6. Behaviour (testable rules)

1. Each kind has a shape, set on the Diagram node: start and end are pills, process a rounded box, decision a diamond, io a parallelogram, subprocess a box with inner bars, connector an ellipse. The text of the kind is part of the node name (`Approve, decision`) so the shape is never the only cue.
2. Layout is `layered`, direction `down` unless set, with arrowheads; edge labels come from `label`, else `condition`.
3. With issues, a panel (`role="region"`, named by the registry) lists them as text, errors first, `id`-linked to the node; nodes with an issue get `data-fkc-issue` (`error` or `warning`) and the severity word in the badge (after the run state, when there is one); an item with a node is a button that moves the focus to it. The panel is absent when there are no issues, and a visually hidden status always says the summary ("No problems found" or the counts).
4. `execution` sets `data-fkc-state` on nodes and edges, writes the state as the badge text (`Active`, `Done`, `Failed`, `Pending`), and draws edges by state: done solid, active thick, failed dashed with a cross, pending dotted. Changing the state moves nothing.
5. A document that cannot be read shows its errors in an alert instead of the diagram.
6. `onIssues` is called with the list when it changes (not on every render).
7. Everything else (keyboard, pan, zoom, minimap, export, hidden list) is Diagram.

## 7. A11y

The hidden list reads `Approve, decision, Active, leads to Pay (yes), Reject (no)`. The validation panel is not a live region (it is visible text); a change in the number of errors is announced by a polite status (4.1.3). Shapes and tones are reinforced by text and by stroke patterns, and forced colours keep the borders.

## 8. Not built (V4a)

Editing (V4b), running (V4c), lanes and pools for the flowchart, curved edges, the positions in `x`/`y` (kept, not used), a visual diff of two models.

## 9. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-17",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
