# Spec: Pipeline

- Tier: C · configKey: `components.defaults.Pipeline`
- Spec source: Diagram (spec/components/Diagram.md); WCAG 1.4.1 (status never by colour alone), 1.1.1, 2.1.1
- Status: approved for implementation (2026-11-17)
- Contract: `packages/react/src/Pipeline/component.json`
- Entry: `@forgekc/react/diagrams` (ADR-0006)
- Primitives: GraphLayout (P19), PanZoom (P18), through Diagram

## 1. Purpose

Stages of a build, deployment or workflow with the state of each and the order they depend on, left to right.

## 2. Props

`stages: PipelineStage[]` (required; `{ id, label, status?, description?, duration?, dependsOn?, group?, startedAt?, endedAt?, elapsed?, progress?, logUrl? }`, `status` is `pending | running | success | failed | skipped`, default `pending`) · `label?: string` · `onSelect?: (id: string) => void` · `onStageClick?: (id: string) => void` · `density?: 'compact' | 'detailed'` (default detailed) · `defaultCollapsed?: string[]` · `onRetry?: (id: string) => void` · `onOpenLog?: (id: string, logUrl?: string) => void` · plus `minimap`, `export`, `height`, `controls` and `texts` as Diagram.

## 3. Behaviour (testable rules)

1. Stages are laid out left to right with `layoutLayered` over `dependsOn` and drawn with arrowheads; unknown dependencies are ignored and a dependency cycle drops the edge that would close it (GraphLayout rule).
2. Each stage shows its status as the badge text from the registry (`Pending`, `Running`, `Succeeded`, `Failed`, `Skipped`) and as `data-fkc-tone` (`default`, `info`, `success`, `danger`, `default`); the text is always present, so colour is never the only cue.
3. A `failed` stage is announced by the hidden list with its badge; no extra live region is added (the consumer announces changes).
4. Changing a status re-renders the badge and tone without moving the nodes (the layout depends only on the structure).
5. Everything else (keyboard, pan, zoom, minimap, export) is Diagram.

### 3.1 Redesign (draft 2026-11-26)

6. Each status has an icon next to the badge text: pending → clock, running → animated ring (Progress
   `shape="ring"` indeterminate), success → check-circle, failed → x-circle, skipped → arrow-right; `pending`
   and `skipped` get different tones.
7. Optional `duration` and `description` per stage, shown under the label.
8. `value` / `defaultValue` / `onChange` replace `stages` (kept as alias). `editable`: add a stage after the
   selected one, connect two stages by dragging from a handle (sets `dependsOn`), rename (F2), delete; undo/redo.
   Status is runtime data and is not editable in the canvas.
9. Parallel stages share a column (a lane) and are joined by a fork/merge connector with arrowheads. `group` marks
   branches that collapse into one expandable node; collapsed members are replaced by that node and the inbound and
   outbound edges are joined to it.
10. `startedAt` and `endedAt` (ISO strings, timestamps or `Date`) are shown as `HH:MM` and `elapsed` in milliseconds as
    a duration. `progress` (0 to 1) draws a bar inside a running stage. In `compact` density the times are omitted.
11. `onStageClick` fires with `onSelect`; activating a stage opens a small menu with `onRetry` and `onOpenLog` (using
    the stage's `logUrl`), which are hidden when neither callback is supplied.
12. A legend lists the five statuses by text and a coloured dot, so status is never colour alone. Status, time and
    progress changes keep the layout and the camera: the plot fits once and live updates only redraw the node.
13. Keyboard navigation (arrows, Home/End, +/-/0) is unchanged; the toggle of a collapsed group is a focusable button.

## 4. A11y

Status is text; the hidden list reads `Build, Started 09:00, 09:01, Succeeded, leads to Unit tests, E2E tests` and
includes the progress percentage for a running stage. The menu is a `role="menu"` with two `menuitem` buttons and
closes on Escape.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-17",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
