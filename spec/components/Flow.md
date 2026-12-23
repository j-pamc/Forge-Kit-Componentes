# Spec: Flow

- Tier: C · configKey: `components.defaults.Flow`
- Status: draft (2026-11-26) — one component for flowcharts, BPMN and the editor
- Stability: **experimental** — props and behaviour may change in any release
- Entry: `@forgekc/react/diagrams`
- Engine: `FlowView` over the internal `Diagram` engine (GraphLayout P19, PanZoom P18). `FlowView` is an internal renderer; the public contract is `Flow` (and `FlowEditorView` through `editable` + `editor`).

## 1. Purpose

One component for process diagrams: steps, decisions and the order between them. The same model is shown in two
notations (flowchart or BPMN) and can be viewed or edited. Editing is a mode of the component, not another component.

## 2. Props

| Prop | Type | Notes |
|---|---|---|
| `value` / `defaultValue` | `FlowModel` | Controlled and uncontrolled model |
| `onChange` | `(model: FlowModel) => void` | Only fires in edit mode |
| `source` | `string` | Alternative input: flow JSON or BPMN XML (detected); ignored when `value`/`defaultValue` is set |
| `notation` | `'flowchart' \| 'bpmn'` | Default `'flowchart'`; picks shapes and markers, never the model |
| `editable` | `boolean` | Default `false`. Shows the palette, handles and inspector |
| `kinds` | `FlowKind[]` | Palette entries in edit mode (default: all kinds of the notation) |
| `execution` | `FlowExecution` | Run state per node (highlight current, done, failed) |
| `validate` | `boolean` | Show the validation panel; `onIssues(issues)` reports them |
| `selected` / `onSelect` | `string` / `(id) => void` | Node selection |
| `label` | `string` | Accessible name of the figure |
| `height`, `controls`, `minimap`, `export`, `texts`, `className`, `style` | | As the engine |

Removed from the public API: `manual`, `onNodeMove` while the layout is automatic, `historyLimit` (fixed at 100).

## 3. Behaviour

1. Edges always end in an arrowhead; a label (or the condition) sits on the edge with a background halo.
2. Text never renders below 12 px: "fit" scrolls the canvas instead of shrinking the drawing beyond that.
3. An edge that skips a layer is routed through a side lane, never over another edge.
4. BPMN shapes use real markers: start/end/intermediate events, gateways with ×/+/○ markers, task-type icons
   (user, service, script, send, receive) drawn as icons, never as letters.
5. Edit mode:
   - One compact toolbar, styled like the RichTextEditor's: square icon-only tools with accessible names and
     tooltips, separated by dividers into groups of node kinds, Connect, Delete and Undo/Redo. The first group
     is the palette: one icon per kind (plus the BPMN kinds when the notation is bpmn). Click adds the node at
     the centre of the viewport; drag a kind onto the canvas to add it at the drop point. The whole toolbar is
     one tab stop with a roving tabindex; the arrow keys move between its tools.
   - Each node shows four connection ports on hover, focus or selection; drag from a port to another node to
     connect. The line follows the pointer, and releasing on empty canvas or pressing Escape cancels. Self-edges
     and duplicates are refused. Keyboard: select a node, activate Connect, choose the target with the arrows and
     press Enter.
   - Inspector panel on the right for the selected node or edge: label, description, kind, an icon picker that
     changes the kind marker, and condition.
   - Delete/Backspace removes the selection; Ctrl+Z / Ctrl+Y undo and redo; every change calls `onChange` once.
   - Below 40rem of container width the palette and inspector become a toolbar and a bottom sheet.
6. Switching `notation` keeps the model and selection; only shapes change.
7. Editing never moves the camera: the view fits once, adding a node or connecting two of them does not refit, and a
   resize of the palette or the inspector keeps the scale. Hover, focus and selection do not animate the view; the
   selection outline is a non-scaling stroke and the ports stay put when the pointer moves onto them. A node drag
   keeps the pointer offset from the node's origin, and dragging never selects text.

## 4. A11y

The figure keeps the hidden text list ("Check the receipt, leads to Valid?"). In edit mode every action has a
keyboard path and a polite status message ("Added step Ship the goods"). Each port has a name with the node and
side, the toolbar is one tab stop with the arrows moving between its icon buttons, and reduced motion removes
the port transitions.

## 5. Migration

`<Flowchart model={m} />` → `<Flow value={m} />`; `<Bpmn xml={x} />` → `<Flow source={x} notation="bpmn" />`;
`<FlowEditor value={m} onChange={f} />` → `<Flow value={m} onChange={f} editable />`.
