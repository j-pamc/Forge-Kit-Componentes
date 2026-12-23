# Spec: Scheduler

- Tier: A (Núcleo) · configKey: `components.defaults.Scheduler`
- Spec source: WAI-ARIA Grid pattern; WCAG 2.1.1 and 2.5.7
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/Scheduler/component.json`

## 1. Purpose

A calendar of events with day, week, month and agenda views, where events can be created, moved and resized with the keyboard or the pointer.

## 2. Structure DOM

```html
<div class="fkc-scheduler" data-fkc-view="week">
  <div class="fkc-scheduler__toolbar">
    <div class="fkc-scheduler__nav">…</div>
    <span class="fkc-scheduler__title">…</span>
    <div class="fkc-scheduler__views" role="radiogroup">…</div>
  </div>
  <div class="fkc-scheduler__grid" role="grid">
    <div class="fkc-scheduler__scroll">…</div>
  </div>
  <span class="fkc-scheduler__live" role="status" aria-live="polite"></span>
</div>
```

Parts: `root`, `toolbar`, `nav`, `title`, `views`, `view`, `scroll`, `grid`, `header`, `corner`, `body`, `rows`, `row`, `time`, `lanes`, `slot`, `events`, `event`, `resize`, `month`, `weekdays`, `weekday`, `week`, `day`, `chip`, `more`, `dayDots`, `dot`, `dayCount`, `popover`, `popoverDay`, `popoverClose`, `popoverList`, `popoverEvent`, `popoverTime`, `popoverColour`, `agenda`, `empty`, `live`. Attributes: `data-fkc-view`, `data-fkc-busy`, `data-fkc-outside`, `data-fkc-more`, `data-fkc-more-trigger`, `data-fkc-popover`.

## 3. Props

`items: SchedulerEvent[]` (required; ISO local date-times, optional `color`) · `filterBar?` (`ReactElement<FilterBarProps>`; the consumer passes `<FilterBar fields={…} quickFilters={…} />` and the scheduler clones it with `value`, `onChange` and `count`) · `filters?` / `defaultFilters?` / `onFiltersChange?` (controlled and uncontrolled `FilterState`) · `date?` / `defaultDate?` · `onDateChange?` · `view?` / `defaultView?` (`week`) · `onViewChange?` · `resources?` · `onCreate?` · `onMove?` · `onResize?` · `onOpen?` · `maxEventsPerDay?` (3) · `onMoreClick?` (called with the day instead of opening the list) · `step?` (30) · `dayStartHour?` (8) · `dayEndHour?` (20) · `firstDayOfWeek?` (1) · `locale?` · `label?` · `texts?`.

## 4. Behaviour (testable rules)

1. The header has previous, next, today and a view switcher (`role="radiogroup"` of buttons); the title is the Intl-formatted visible range. All calendar maths goes through the `@forgekc/core` date helpers.
2. The agenda view is a chronological `ul` grouped by day with every event as a button; it is always offered by the view switcher.
3. Week and day views render a time grid (`role="grid"`) with events as buttons positioned by time; month renders a grid of days with event chips and a `+n more` indicator. Grids scroll inside their own container and never widen the page. Day lanes keep a minimum width so slots and overlapping event buttons stay at least 24 px by 24 px targets.
4. Arrow keys move the focused slot or event cell by day or step (mirrored under `dir="rtl"`); Enter on a slot creates a one-step range, Enter on an event opens it; Alt+Arrow moves an event by step or day and Alt+Shift+Arrow resizes it, with the new ISO values sent to `onMove` / `onResize`; moves are announced in a polite live region. A slot covered by an event is `aria-hidden` and not a tab stop — the event button is its accessible and pointer target — but the grid's arrow keys can still focus it.
5. Pointer down on an empty slot then drag creates a range; dragging an event body moves it; dragging its bottom edge resizes it. Every pointer action has the keyboard equivalent above.
6. Overlapping events share the column width. All times are local, with no time zone conversion.
7. The previous and next chevrons mirror in right-to-left.
8. **Filtering.** `applyFilters` runs before layout from `filters` / `defaultFilters`, so non-matching events disappear from every view. `filters` is controlled, `defaultFilters` seeds the uncontrolled state and `onFiltersChange` receives the complete next state. The scheduler renders only the `filterBar` element it is given (see Filtering), so an external bar can drive the same state.
9. **Month overflow.** A day shows at most `maxEventsPerDay` chips (default 3); the remaining count is a `+n more` button. Clicking or pressing Enter on it opens a `role="dialog"` popover anchored to the day cell with the day title, a close button and ALL that day's events (time, title, colour). Popover events call `onOpen` like grid events; Escape closes the popover and returns focus to the trigger. `onMoreClick` overrides the popover with the day (for example to switch to day view). On narrow screens the chips are replaced by dots and a count, and tapping the day cell opens the same list.

## 5. Filtering

FilterBar is composed by the consumer, so the component never imports the filter UI:

```tsx
import { FilterBar } from '@forgekc/react';
import { Scheduler } from '@forgekc/react';

<Scheduler
  items={events}
  resources={resources}
  filterBar={
    <FilterBar
      fields={[
        { id: 'title', label: 'Title', type: 'text', get: (event) => event.title },
        {
          id: 'resource',
          label: 'Resource',
          type: 'select',
          options: resources.map((resource) => ({
            value: resource.id,
            label: resource.title
          })),
          get: (event) => event.resourceId
        }
      ]}
      quickFilters={quickFilters}
    />
  }
/>
```

The element is cloned with `value={filters}`, `onChange` (wired to `onFiltersChange`) and `count`. Filtering itself comes from `@forgekc/behaviors`, so `filters` also works when the bar is rendered elsewhere on the page.

## 6. A11y

The grid follows the WAI-ARIA Grid pattern with row, columnheader, rowheader and gridcell roles. A month day is named by its full date and its events. An event `href` follows the same URL rule as `Link`. The agenda list is the full keyboard and screen-reader alternative. Enter and Alt+Arrow cover every pointer gesture, moves are announced through `role="status"`, focus is visible with `--fkc-focus-ring`, and no event relies on colour alone. The month day popover is a labelled non-modal dialog: opening it focuses the close button, Escape returns focus to the `+n more` trigger, and every listed event is a button with its time and title in its accessible name.

## 7. Required tests

Header and radiogroup; agenda order and empty state; week/day/month structure; resource columns; keyboard create, open, focus movement, RTL mirroring, move and resize; pointer create, move and resize; overlap widths; live announcements; month overflow count and `maxEventsPerDay`; popover lists all events with time, title and colour; popover keyboard (Enter opens, Escape restores focus) and close button; `onMoreClick` override; narrow-screen dots and day-tap list.

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/grid/"]
}
```
