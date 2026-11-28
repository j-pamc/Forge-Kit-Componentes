# Spec: Kanban

- Tier: A (Núcleo) · configKey: `components.defaults.Kanban`
- Spec source: WAI-ARIA region/section semantics; WCAG 2.1.1 (keyboard), 2.5.7 (dragging movements) and 1.4.1 (use of color)
- Status: rebuilt for the visual lot, V2 (2026-11-17); the first rules are the approved contract of 2026-11-14, rules 7 to 13 are new
- Entry: `@forgekc/react/planning` (ADR-0006), no longer exported from `@forgekc/react`
- Primitives: DragSession (P11) from `@forgekc/behaviors`
- Contract: `packages/react/src/Kanban/component.json`

## 1. Purpose

A board of columns holding cards that can be moved between columns by pointer or keyboard, with optional work-in-progress limits.

## 2. Props

`columns` (array of `{ id, title, limit?, color? }`, required; `color` feeds the heading dot) · `cards` (array of `{ id, columnId, laneId?, title, description?, labels?, assignee?, dueDate?, priority? }`, required; `dueDate` is an ISO date and `priority` is `none | low | medium | high | urgent`) · `lanes?` (array of `{ id, title }`; swimlanes, each a row of cells) · `onMove?` (receives `{ cardId, fromColumnId, toColumnId, fromLaneId?, toLaneId?, index }` and may return a promise; the consumer updates the cards) · `filterBar?` (`ReactElement<FilterBarProps>`; the consumer passes `<FilterBar fields={…} quickFilters={…} />` and the board clones it with `value`, `onChange` and `count`) · `filters?` / `defaultFilters?` / `onFiltersChange?` (controlled and uncontrolled `FilterState`) · `readOnly?` (no drag, no menu, no keyboard moves) · `undo?` (default true; offers Undo after a move) · `renderCard?` (replaces the content of a card) · `label?` (accessible name of the region) · `onCardOpen?` (receives the card id) · `onCardAdd?` (receives the column id from the "+ Add card" button at its bottom) · `density?` (`comfortable` or `compact`) · `loading?` (shows the skeleton instead of the cards) · `texts?: { moveTo?, limitReached?, moved?, cards?, undo?, undone?, failed?, instructions?, noMatches?, collapse?, expand?, addCard?, empty?, wipExceeded?, dropped?, priority?, overdue?, due?, loading?, grab? }`.

## 3. Behaviour (testable rules)

1. The board renders a `region` with an accessible name; each column is a `section` with a heading containing the title and the card count (`n` or `n / limit`) and a `ul` of cards. A column at its limit shows the `Limit reached` text and refuses drops into it.
2. Pointer: `pointerdown` starts a drag, `pointermove` tracks the column under the pointer and `pointerup` drops, calling `onMove`. This is a convenience, never the only path.
3. Every card has a `Move to` menu button (shared `DropdownMenu`) listing the other columns; choosing one moves the card to the end of the target column. `Alt+ArrowLeft`/`Alt+ArrowRight` move to the neighbouring column (mirrored under `dir="rtl"`); `Alt+ArrowUp`/`Alt+ArrowDown` reorder inside the column.
4. Moves and refusals are announced through a polite live region using `texts.moved` and `texts.limitReached`; focus returns to the moved card after the consumer re-renders.
5. The board scrolls horizontally inside its own container and never makes the page scroll sideways; columns have a minimum inline size token.
6. Repeating the same move is announced again; a cancelled pointer gesture drops the drag; `onMove` absent means no focus is queued for a later unrelated update; the card does not scroll the page on touch drag (`touch-action: none`).

7. **DragSession.** Pointer drags use `createDragSession`: a press becomes a drag after 3 px, the cell under the pointer is the target, a drop outside every cell or a pointer cancel leaves the card where it was. The drop index inside the target is the number of cards in that cell whose vertical midpoint is above the pointer, so a card can be dropped between two cards and reordered inside its own column. The session's pickup, over, drop, cancel and refused events are announced through the live region.
8. **Swimlanes.** With `lanes`, the board is a grid: one `section` per lane with a heading, and inside it one cell per column. A card belongs to the lane named by `laneId`; a card without a known lane goes to the first lane. A drop into a cell moves the card to that column and lane. The work-in-progress limit counts the cards of a column across all lanes.
9. **Optimistic move.** A move shows at once: the board draws the card in the target cell without waiting for the consumer. If `onMove` returns a promise that rejects, the card returns to its place and the `failed` text is announced; if it resolves, the board keeps the move until `cards` changes (the consumer must apply it). A new `cards` array always replaces the optimistic state.
10. **Undo.** After an accepted move, an `Undo` button appears next to the live region (unless `undo` is false); it calls `onMove` with the inverse move, announces `undone` and hides. The button is replaced by the next move and disappears when `cards` shows the card somewhere other than where the move put it.
11. **`readOnly`** renders no Move to menu, starts no pointer drag and ignores the Alt arrows; the cards stay focusable.
12. **`renderCard`** receives the card and replaces the title and description inside the content wrapper; the wrapper, the menu and the keyboard stay.
13. **Instructions.** The board has a visually hidden description of the keyboard moves (`instructions` text) referenced by `aria-describedby` on every card. A card whose column is unknown is not rendered and a card of an unknown lane goes to the first lane.
14. **Filtering.** `applyFilters` runs before layout, so non-matching cards disappear but every column stays visible; a column with no matching cards shows the `noMatches` hint. `filters` is controlled, `defaultFilters` seeds the uncontrolled state, and `onFiltersChange` receives the complete next state. The board renders only the `filterBar` element it is given (see Filtering), so an external bar can drive the same state. The built-in field set covers `title` and `column`; a consumer needing label or assignee fields passes them through `filterBar`.

15. **Card content.** A card shows its title, a description clamped to two lines, and a meta row with the assignee avatar (initials), ISO due date (an overdue date gets the danger colour and an `Overdue` accessible label), a priority icon and one chip per label. Hover lifts the card with the shadow token; `:focus-visible` keeps a focus ring. `density="compact"` tightens the card and column spacing through `data-fkc-density`.
16. **Column chrome.** Each heading carries a `color` dot, the title and the count (`n` or `n / limit`); exceeding the limit (not merely reaching it) adds the `WIP limit exceeded` warning and `data-fkc-wip-exceeded`. A native `<details>` collapses a column to a narrow vertical strip, and a `+ Add card` button at the bottom calls `onCardAdd(columnId)`. The board is a scroll-snap container and columns use the `--fkc-kanban-column-inline-size` token.
17. **Drag visuals.** During a pointer drag the source card is replaced by a placeholder of its measured height with a drop line at the top. The board scrolls when the pointer approaches either edge. After a drop the card settles with a short animation; `prefers-reduced-motion: reduce` removes the animation, the hover lift and smooth scrolling.
18. **Keyboard grab.** Space picks up a focused card, arrows move the target, Space drops it and Escape cancels. Pickup, movement over a column, cancellation and drop are all announced politely. `Alt+arrows` keeps the direct-move shortcut from rule 3; `readOnly` disables both.
19. **Empty and loading states.** A column without visible cards shows the `empty` hint (unless filtering, which uses `noMatches`); `loading` replaces the cards with a shimmering skeleton and sets `data-fkc-loading`.

## 4. Filtering

FilterBar is composed by the consumer, so the planning entry never imports the filter UI:

```tsx
import { FilterBar } from '@forgekc/react';
import { Kanban } from '@forgekc/react/planning';

<Kanban
  columns={columns}
  cards={cards}
  filterBar={
    <FilterBar
      fields={[
        { id: 'title', label: 'Title', type: 'text', get: (card) => card.title },
        {
          id: 'column',
          label: 'Column',
          type: 'select',
          options: columns.map((column) => ({ value: column.id, label: column.title })),
          get: (card) => card.columnId
        }
      ]}
      quickFilters={quickFilters}
    />
  }
/>
```

The element is cloned with `value={filters}`, `onChange` (wired to `onFiltersChange`) and `count`. Filtering itself comes from `@forgekc/behaviors`, so `filters` also works when the bar is rendered elsewhere on the page.

## 5. A11y

- Region and section landmarks give the board and each column an accessible name; headings carry the text count, so the limit is never conveyed by color alone.
- Every move is available from the keyboard and from a menu, not only by dragging (WCAG 2.5.7).
- The live region is polite and announces both successful moves and refusals.
- `Alt` plus arrows avoids conflicting with page scrolling and text navigation.
- Undo is a real button after the live region text, so a mistaken move can be reverted without dragging again.

## Keyboard shortcuts

Configured with the `shortcuts` prop (action to keys, or `false`) or `config.shortcuts.overrides` on the provider. Arrows, Home, End, Enter, Space, Escape and Tab stay fixed for ARIA navigation and are not remappable.

| Id | Default key | Remappable |
| --- | --- | --- |
| `Kanban.moveCardLeft` | `Mod+Shift+ArrowLeft` | yes |
| `Kanban.moveCardRight` | `Mod+Shift+ArrowRight` | yes |
| `Kanban.addCard` | `Mod+Alt+N` | yes |

`Alt+ArrowUp` / `Alt+ArrowDown` reorder the focused card and `Alt+ArrowLeft` / `Alt+ArrowRight` move it across columns: these are ARIA-style navigation keys and stay fixed (no).

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
