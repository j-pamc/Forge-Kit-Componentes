# Spec: Gantt

- Tier: A (Núcleo) · configKey: `components.defaults.Gantt`
- Spec source: table semantics as the accessible alternative; WCAG 2.1.1 (keyboard), 2.5.7 (dragging movements) and 1.4.1 (use of color)
- Status: Notion Timeline look and feel, GN2 (2026-11-27); GN5 (2026-11-27) fixes the working page. Rules 1 to 12 keep the approved contract, rules 13 to 16 are the timeline polish and direct manipulations, rules 17 to 22 are the functional-page fixes.
- Entry: `@forgekc/react/planning` (ADR-0006), no longer exported from `@forgekc/react`
- Primitives: DragSession (P11) from `@forgekc/behaviors`; Resizable for the splitter
- Contract: `packages/react/src/Gantt/component.json`

## 1. Purpose

A project timeline of tasks drawn as white cards on a date scale, with curved dependencies, a sticky compact header and an optional table that is the complete accessible alternative. It follows the Timeline view of a Notion database: the component sits flush, the canvas is white and the rows are quiet.

## 2. Props

`tasks` (array of `{ id, name, start, end, group?, progress?, dependsOn?, milestone?, color?, assignee? }`, required; inclusive ISO dates; `group` is an optional phase label shown at the first task of a consecutive block; `color` is a chart slot 1–8, a semantic tone, a token name or any CSS colour; `assignee` is a display name shown as initials) · `scale?: 'day' | 'week' | 'month' | 'quarter' | 'year'` (week) · `defaultScale?` (initial scale when `scale` is uncontrolled, week) · `onScaleChange?` (receives the chosen scale) · `filterBar?` (a `<FilterBar fields={…} />` element rendered under the toolbar; the caller filters `tasks`) · `onTaskChange?` (receives the task id, the new inclusive ISO start and end, and, on a dependency drop, the new `dependsOn` array) · `onDependencyCreate?` (receives `{ from, to }` when the dependency dot is dropped on another bar) · `onTaskOpen?` (receives the task id) · `onTaskCreate?` (receives an optional draft `{ start, end }`) · `label?` (accessible name, also shown in the toolbar title slot) · `showTable?: boolean` (false; the side table, controlled when given) · `onShowTableChange?` (receives the next visibility from the table toggle) · `columns?: Array<'name' | 'start' | 'end' | 'progress' | 'slack' | 'assignee'>` (name, dates, assignee, progress) · `calendar?: { workingDays?: number[]; holidays?: string[] }` (working weekdays 0 to 6 and ISO holidays; omitted means every day works) · `showCritical?: boolean` (false; computes the critical path) · `showProgress?: boolean` (false; draws the progress fill) · `locale?` (BCP-47 tag for Intl labels) · `today?` (ISO date of the today marker) · `maxHeight?: number | string` (560; tallest canvas before it scrolls vertically) · `texts?: { label?, scale?, day?, week?, month?, quarter?, year?, name?, start?, end?, dates?, assignee?, progress?, dependsOn?, none?, percent?, duration?, moved?, resized?, linked?, rejected?, empty?, emptyHint?, critical?, slack?, conflict?, overdue?, cycle?, splitter?, today?, previous?, next?, showTable?, hideTable?, newTask? }`.

## 3. Behaviour (testable rules)

1. The table is optional and off by default. When shown, it is a real `table` with one row per task, the chosen property columns and an always-present Depends on column listing predecessor names. The drawing renders a header of date ticks plus one bar per task; every decorative layer (shading, connectors, today line, labels, draft) is `aria-hidden`, while each focusable bar carries its name and dates as its accessible name, so the table remains the complete accessible alternative.
2. Bars sit at their start and end on the chosen scale using the `@forgekc/core` date helpers. Progress is drawn only with `showProgress`, as a subtle fill of the task colour at 12 %, and remains available as a percentage in the table. Dependencies are cubic bezier connectors from the end of each predecessor to the start of the task.
3. Keyboard: table rows use a roving tabindex with `ArrowUp`, `ArrowDown`, `Home` and `End`; `Enter` calls `onTaskOpen`, and the row keeps the `Alt+Arrow` move and `Alt+Shift+Arrow` resize shortcuts. A focused bar also uses `ArrowLeft`/`ArrowRight` to move, `Shift+ArrowLeft`/`Shift+ArrowRight` to move its end and `Alt+ArrowLeft`/`Alt+ArrowRight` to move its start, one day at a time and mirrored under `dir="rtl"`. Every change calls `onTaskChange` with ISO dates and is announced politely.
4. Pointer: dragging a bar moves it by whole days and dragging either 6 px edge handle resizes it, with a tooltip of the new dates and duration above the bar that disappears on release. Hovering or focusing a bar reveals both resize handles. The round dot on the right edge is dragged onto another bar to add a dependency: a temporary curve follows the pointer, and the drop calls `onDependencyCreate({ from, to })` when given, otherwise `onTaskChange` with the new dependency ids. The keyboard path above is always equivalent. A task whose new end is before its start is rejected and announced.
5. The timeline scrolls horizontally inside its own container, the table and timeline stack on narrow containers, and the page never scrolls sideways. The table wrapper is itself focusable so keyboard users can scroll it even when it has no rows.
6. Bars are distinguished by their label and colour dot, never by color alone. Progress is text in the table; the critical state has text and an outline.
7. Moving or resizing with the keyboard or a drag announces only when `onTaskChange` exists to receive it; a cancelled pointer gesture drops the drag; the selected scale keeps its fill on hover; bars and handles show the focus ring and keep a border in forced-colors mode.

8. **Calendar.** With `calendar`, non-working days are shaded in the timeline on the day and week scales, and every duration below counts working days only. The shading is decoration: the table states the dates.
9. **Critical path.** With `showCritical`, `computeSchedule` (finish-to-start dependencies, working days) marks each task: the forward pass starts a task at the later of its planned start and the day after its predecessors finish, the backward pass runs from the project finish, and a task with zero slack is critical. A critical bar has `data-fkc-critical` and a thicker outline, and its table row shows a star icon after the name, labelled `Critical` for screen readers and with the same tooltip, so colour is never the only cue. The table gains a `Slack` column in working days.
10. **Conflicts and cycles.** A task whose planned start is not after a predecessor's planned end gets `data-fkc-conflict` and an alert icon after its name, labelled `Starts before a predecessor ends`. Dependencies that form a cycle show the `cycle` text in a polite status and mark nothing critical.
11. **Splitter.** With `showTable`, the table and the timeline sit in a `Resizable` (default 35 % for the table, 20 to 70 %), so the user can give either more room; on narrow containers the panes stack and the splitter is hidden, as Resizable does.
12. **DragSession.** Bar drags use `createDragSession`: a press becomes a drag after 3 px, the whole timeline is the one target, the horizontal distance becomes a number of days, and a pointer cancel drops the drag. Moving and resizing by pointer and by keyboard share the same `onTaskChange` path and announcements.

13. **Canvas and header.** The height is the toolbar (44 px), the header (32 px), the 40 px rows and one "+ New" row; it scrolls vertically only when taller than `maxHeight` (default 560 px). Horizontal scrolling is the norm and its thin scrollbar appears on hover. The header is sticky, holds the bold month name above the first day of each month and the muted day numbers, and marks today's number with a red filled circle. The red 1.5 px today line starts under that circle and crosses the rows.
14. **Bar anatomy.** A bar is 28 px high, radius 6 px, white (`--fkc-color-surface`), with a 1 px border and the small shadow; hover raises the shadow and darkens the border. It holds a 6 px task-colour dot and the medium task name, plus the assignee initials at the right when they fit. Without `showProgress` there is no progress element. When the bar is narrower than its text, the name is drawn to its right in the muted colour. Hovering or focusing the bar reveals two 6 px resize handles, and hover also reveals the round dependency dot.
15. **"+ New" row.** When `onTaskCreate` is given, a muted row with a plus icon closes the canvas and calls `onTaskCreate()`; dragging on empty canvas draws a draft bar and calls `onTaskCreate({ start, end })` with inclusive ISO dates. Without the prop the row is absent.
16. **Dependencies and grid.** Connectors are cubic beziers (`C`) in the muted colour at 60 % opacity and 1.5 px, with a small arrowhead; hovering a bar highlights its connectors. Grid lines are faint vertical lines at each day (day scale) or week start (week scale), weekends are a very light tint, and row separators use the border colour at 50 %. The table keeps the same 40 px rows and no heavy borders.

17. **One working component.** The toolbar owns Today, previous/next, the Day/Week/Month/Quarter/Year menu, the table toggle and an optional `filterBar` slot under it; a page shows one Gantt, never one copy per scale. Changing scale restores the date that was centred in the viewport; Today clears the previous/next offset and centres the real today date. The month range ends with the month of the last task, so a project spanning months is never clipped.
18. **Live manipulation.** A pointer drag or resize previews the new dates on both the bar and its connectors in the same render, commits through the same `onTaskChange` path on drop, and keeps the resize handles when a resize collapses the bar to one day. A dropped dependency adds the arrow without moving the bars; when an overlay (splitter, tooltip) covers the target bar, a geometric hit test on the bar rectangles finds it anyway.
19. **Labels and connectors.** An outside label is capped by the room it actually has and moves to the emptier side when outgoing connectors leave the short bar to the right, so it never covers an arrow or the next bar.
20. **Overdue.** A task whose inclusive end is before `today` and whose progress is below 100 gets `data-fkc-overdue`, a danger border, a clock icon labelled `Overdue` after the name in the table, and the localised `Overdue` text in the bar's accessible name; a completed task is never overdue.
21. **Shading and alignment.** Non-working days are shaded once: with a calendar the off-day layer covers weekends, so the weekend layer only shades weekends the calendar treats as working. The header and the table's name column stay sticky, table and timeline keep the same 40 px rows, and a spacer matching the "+ New" row lets both panes scroll through the same range. Below 48 rem the table stacks above the timeline and the splitter is hidden.
22. **Table columns.** Each column has a declared width that is also its minimum: Name 14 rem, Dates 9 rem, Assignee 8 rem, Progress 6 rem, Slack and After 5 rem. The table pane never opens narrower than Name and Dates together, and the table scrolls horizontally inside its own pane instead of squeezing the columns. Cells hold one line with an ellipsis and a `title` with the full value, except the task name, which wraps to two lines at most. Assignee shows initials and the name on one row.

## 4. A11y

- The table is the accessible representation: headers, one row per task, assignee and predecessor names as text.
- The decorative layers of the drawing are `aria-hidden`, so assistive technology never depends on SVG or bar positions; the bars stay focusable with a text name, and the "+ New" row lives outside them and stays reachable.
- All pointer operations have keyboard equivalents (WCAG 2.5.7) and every change is announced through a polite live region.
- The table row keeps `Alt` plus arrows to avoid conflicting with scrolling and text navigation; the focused bar uses the direct arrows. Direction is mirrored under RTL.
- Progress, criticality and dependencies are available as text, so color and lines are never the only information (WCAG 1.4.1).

## 5. Not in this version

A hierarchy of summary tasks on a TreeTable left pane, resource levelling, start-to-start and other dependency types, baselines and PDF or image export are not implemented.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-26",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/table/"],
  "assistedBy": null
}
```
