# Spec: FlowEditor

- Tier: C · configKey: `components.defaults.FlowEditor`
- Spec source: Flowchart (spec/components/Flowchart.md), Bpmn (spec/components/Bpmn.md), Diagram (spec/components/Diagram.md); WCAG 2.1.1 (keyboard), 2.5.7 (dragging movements, a pointer-free alternative), 3.3.1, 4.1.3 (status messages)
- Status: approved for implementation (2026-11-19), editing mode (V4b)
- Contract: `packages/react/src/FlowEditor/component.json`
- Entry: `@forgekc/react/flow-editor` (ADR-0006), apart from `diagrams` because it brings Input and Select with it
- Primitives: Diagram (node dragging, manual layout), Flowchart's FlowView (validation panel), Input, Select

## 1. Purpose

Edits a flow model: add steps, move them, connect them, rename them, change their kind and delete them, with undo and redo and the validation of the model beside it. The same editor serves the flowchart and the BPMN notation, chosen by `value.notation`.

## 2. Props

`value?: FlowModel` (controlled) · `defaultValue?: FlowModel` (uncontrolled start, an empty flowchart when neither is given) · `onChange?: (model: FlowModel) => void` · `label?: string` · `kinds?: FlowKind[]` (the palette; default every kind of the notation) · `validate?: boolean` (true) · `onIssues?: (issues: FlowIssue[]) => void` · `onSelect?: (id: string | null) => void` · `readOnly?: boolean` (false) · `historyLimit?: number` (100) · `height?: number` (480) · `minimap?: boolean`. With `value`, the editor holds no model of its own: every edit is a new model passed to `onChange`, and a parent that ignores it keeps what it shows. With `defaultValue` the editor keeps the model itself and `onChange` only reports it.

## 3. Pure functions (no React, tested alone; file `Flowchart/edit.ts`)

All return a new model and never change their input; an operation that cannot apply returns the same model (`===`).

`placeNodes(model)` · `addNode(model, kind, options?) → { model, id }` · `moveNode(model, id, x, y)` · `setNode(model, id, patch)` · `removeNode(model, id)` · `connect(model, from, to) → { model, id }` · `setEdge(model, id, patch)` · `removeEdge(model, id)` · `createHistory(initial, limit?)` with `push(model, key?)`, `undo()`, `redo()`, `canUndo()`, `canRedo()`, `reset(model)`, `current()`.

- `placeNodes` gives every node without `x` and `y` the position the layered layout would give it and leaves the others alone.
- `addNode` makes a unique id `<kind>-<n>` (the smallest `n` not used, among nodes), a default label from the kind text, and puts the node below the lowest node (or at the origin of an empty model); `options` can set `label`, `x`, `y`. A kind that is not in the notation returns the same model and `id: ''`.
- `connect` refuses (same model, `id: ''`) a missing endpoint, the same pair twice, and a connection that starts at an end or enters a start. A self loop is allowed (validation warns). The id is `edge-<n>`, the smallest `n` not used among edges.
- `removeNode` also removes every edge that touches the node.
- `setNode` accepts `label`, `description` and `kind` (a kind outside the notation is ignored); an empty `description` removes the key.
- `moveNode` rounds to whole units.
- History: `push` after a change; a repeated `key` (such as `move:<id>`) replaces the top entry instead of adding one, so a drag is one step; `undo`/`redo` return the model to apply; a new `push` clears the redo branch; the stack never holds more than `limit + 1` models.

## 4. Behaviour (testable rules)

1. **Structure.** A root with a toolbar (`role="toolbar"`, named by the registry), the canvas (a Diagram in manual layout, with the validation panel under it) and, when something is selected, an inspector. The toolbar has one button per kind (`Add <kind>`), `Connect` (`aria-pressed`), `Delete`, `Undo` and `Redo`; `Delete` needs a selection, `Undo`/`Redo` need history, and with `readOnly` every editing control is disabled and the canvas does not move nodes.
2. **Positions.** The model is shown with `placeNodes`; the first edit writes the positions of every node, so the editor never moves a node by itself afterwards. The view is fitted when the number of nodes changes, not when a node moves.
3. **Add.** Each `Add <kind>` button adds a node (rule `addNode`), selects it and moves the focus to the `Label` field of the inspector so it can be named at once; the status says what was added.
4. **Select.** Clicking a node, or Enter or Space on it, selects it (`onSelect`); the canvas `Escape` clears the selection. The selected node is `aria-pressed` and its inspector shows `Label`, `Description` and `Kind`, `Delete`, and the connections.
5. **Move.** Dragging a node with the pointer moves it (a threshold of 3 px separates a click from a drag, and a drag never selects). The keyboard alternative: with a node focused, `Alt` with an arrow moves it 8 units, `Alt` with `Shift` 32. Each run is one history step.
6. **Connect.** Two ways, neither needs dragging: the inspector's `Connect to` select with a `Connect` button, and the toolbar `Connect` mode (the next node activated becomes the target and the mode ends; `Escape` cancels it). The inspector lists the outgoing connections of the selected node, each with its target name, a `Label` field, a `Condition` field and a `Remove` button.
7. **Edit.** The fields of the inspector apply on every change (one history step per field until another action); a kind select lists only the kinds of the notation.
8. **Delete.** `Delete` or `Backspace` on a focused node (not inside a field) removes that node, and the toolbar `Delete` removes the selected node; either way its edges go with it, the selection is cleared if it was the one removed, and the focus moves to the first remaining node, or to the toolbar when none is left.
9. **Undo and redo.** `Ctrl` or `Cmd` with `Z` undoes, with `Y` or `Shift` and `Z` redoes, and the toolbar buttons do the same. A `value` that the editor did not produce (a reference that is neither the last one it emitted nor the one it is at in its history) clears the history.
10. **Status.** A visually hidden `role="status"` says what each action did (`Added step "Step 1"`, `Moved "A"`, `Connected "A" to "B"`, `Deleted "A"`, `Undid`, `Redid`, and the reason a connection was refused); it is updated once per action, not per pixel of a drag.
11. **Validation.** The panel and the node marks of Flowchart (spec/components/Flowchart.md) update with every edit, and `onIssues` is called when the list changes.

## 5. A11y

Everything a pointer can do is done by keys and buttons (2.1.1, 2.5.7). The toolbar is one tab stop group with its buttons in order; the canvas keeps the roving tabindex of Diagram; fields are labelled; the status is polite (4.1.3); the validation panel stays visible text. Focus is never lost: after a delete it goes to a node or the toolbar, after an add to the label field.

## 6. Not built (V4b)

Dragging a connection from a handle, selecting an edge on the canvas (edges are edited from the inspector), multi-select, copy and paste, curved or manually routed edges, alignment guides, resizing a node, editing `x`/`y` in the inspector, and saving anything (the application owns the model). Running the model is V4c.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-19",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/", "https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html"],
  "assistedBy": null
}
```
