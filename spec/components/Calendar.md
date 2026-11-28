# Spec: Calendar — deprecated

> **Moved to [DatePicker](./DatePicker.md) `inline` (T1020).** Calendar is now a thin,
> deprecated wrapper around `<DatePicker inline … />` (single mode, no field); keep using this
> page only for the old prop mapping and the `fkc-calendar__*` class aliases.

- Tier: A (Núcleo) · configKey: `components.defaults.Calendar`
- Spec source: APG Date Picker Dialog + APG grid pattern; ADR-0003 (accepted) for the keyboard map and civil dates
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/Calendar/component.json`
- Depends on: `@forgekc/core` date kit (`spec/core/date-kit.md`)

## 1. Purpose

The date grid itself (A9): a month view with the APG keyboard map. No popover, no input — `DatePicker` (next slice) composes this inside a Positioner.

## 2. Structure DOM

```html
<div class="fkc-calendar">
  <div class="fkc-calendar__toolbar">
    <button class="fkc-calendar__nav" data-fkc-nav="prev" aria-label="Previous month">…</button>
    <span class="fkc-calendar__month" id="cal-month">November 2026</span>   <!-- Intl, locale -->
    <button class="fkc-calendar__nav" data-fkc-nav="next" aria-label="Next month">…</button>
    <button class="fkc-calendar__today">Today</button>                      <!-- datepicker.today -->
  </div>
  <div class="fkc-calendar__months" data-fkc-months="1">
    <div class="fkc-calendar__month-panel">
      <span class="fkc-calendar__month fkc-visually-hidden" id="cal-month">November 2026</span>
      <div class="fkc-calendar__grid" role="grid" aria-labelledby="cal-month" data-fkc-first-day="1">
        <div class="fkc-calendar__header" role="row">
          <span class="fkc-calendar__columnheader" role="columnheader" aria-label="Monday">
            <abbr title="Monday">
              <span class="fkc-calendar__weekday fkc-calendar__weekday--short">Mon</span>
              <span class="fkc-calendar__weekday fkc-calendar__weekday--narrow" aria-hidden="true">M</span>
            </abbr>
          </span> × 7
        </div>
        <div class="fkc-calendar__body">
          <div class="fkc-calendar__row" role="row">
            <span class="fkc-calendar__week" role="rowheader">45</span>          <!-- only with showWeekNumbers -->
            <button class="fkc-calendar__day" role="gridcell" tabindex="0|-1"
                    aria-selected aria-current="date" aria-disabled
                    data-fkc-day="2026-11-08" data-fkc-outside data-fkc-today>8</button>
          </div> × 6
        </div>
      </div>
    </div> × numberOfMonths
  </div>
</div>
```

Parts: `root`, `toolbar`, `nav`, `month`, `months`, `month-panel`, `grid`, `header`, `columnheader`, `weekday`, `row`, `week`, `day`, `today`.
Attributes: `data-fkc-day` (ISO), `data-fkc-outside`, `data-fkc-today`, `data-fkc-nav`, `data-fkc-first-day`, `data-fkc-months`.

## 3. Props

| Prop | Type | Default |
| --- | --- | --- |
| `value` | `ISODate \| null` | null (nothing selected) |
| `onChange` | `(date: ISODate) => void` | — |
| `today` | `ISODate` | `todayISO()` (injectable for tests) |
| `defaultMonth` | `ISODate` | `value` → `today` |
| `min`, `max` | `ISODate` | — |
| `disabledDates` | `ISODate[]` | [] |
| `disabledDays` | `number[]` (0=Sunday..6=Saturday) | [] |
| `firstDayOfWeek` | `0..6` | 1 (Monday; later from `regional`) |
| `showWeekNumbers` | `boolean` | false |
| `locale` | `string` | provider `regional.locale` → `en` |
| `label` | `string` | — (else `aria-labelledby` the month heading) |
| `numberOfMonths` | `number` | 1 (renders consecutive months) |

## 4. Behaviour (testable rules)

1. **Grid semantics:** `role="grid"` labelled by the month heading (locale-formatted via `Intl`, `timeZone: 'UTC'`); one `role="row"` of 7 `role="columnheader"` (aria-label = full weekday; visible = short, with an Intl `narrow` alternative for narrow containers); **6 rows × 7 gridcells = 42 days** from `buildMonthGrid`. With `numberOfMonths > 1` each month keeps its own grid and heading inside `fkc-calendar__months`.
2. **Roving tabindex:** exactly one day with `tabindex="0"` (the active day: `value` → `today` → first enabled of the view); all others `-1`. Grid is a single tab stop. When toolbar navigation moves the active day out of the view, the tab stop becomes the first enabled day of the visible grid, never a disabled or outside-month cell.
3. **Active/selected/current:** active day gets `data-fkc-day` + focus follows keyboard moves; `aria-selected="true"` on `value`; `aria-current="date"` on `today`; `data-fkc-today` / `data-fkc-outside` flags.
4. **Keyboard (APG, spec of ADR-0003):** ←/→ = ±1 day · ↑/↓ = ∓/± 1 week · `PageUp`/`PageDown` = ∓/± 1 month · `Shift+PageUp/Down` = ∓/± 1 year · `Home`/`End` = first/last day of the week (`firstDayOfWeek`) · `Enter`/`Space` = select the focused day. Movement and selection start from the focused cell.
5. **Focus follows the view:** moving outside the visible month re-renders the neighbouring month and keeps focus on the same day (no focus loss).
6. **Disabled:** `min`/`max` bounds, `disabledDates`, `disabledDays` → `aria-disabled="true"`; **movement skips disabled days** (bounded search, stays put if none found); `Enter`/`Space` on a disabled day never calls `onChange`; nav to a month whose target day is clamped+disabled keeps focus.
7. **Clamping:** `PageUp`/`PageDown`/year moves clamp the day to the target month's last day (date kit rule 8) and then land on the nearest enabled day inside that month, staying put only when the whole month is disabled.
8. **Toolbar:** prev/next month buttons (labels `datepicker.prevMonth`/`datepicker.nextMonth` via `texts` > context) and Today (`datepicker.today`) which sets the view to `today` and makes it active when enabled.
9. **Week numbers** (`showWeekNumbers`): a `role="rowheader"` cell per row with `isoWeekNumber` of the row's first day (ISO-8601, independent of `firstDayOfWeek`).
10. **No loose strings:** only `Intl` output (month, weekdays) and the three message keys; all other text is content-free.
11. **Clearing:** setting `value` back to `null` returns the visible month and the active day to `today`; an initial `null` keeps `defaultMonth`.
12. **Direction:** under `dir="rtl"` the prev/next chevrons mirror with the directional icon modifier, while the `Left`/`Right` keys keep moving the day that is visually left or right.
13. **Fluid grid and narrow containers:** the month grid is seven equal columns with `minmax(var(--fkc-calendar-cell-min), 1fr)` and square-ish day cells; the root never exceeds its container's inline size and 280px has no horizontal overflow. The toolbar keeps one control row (Today moves below it) and the weekday labels switch to the Intl narrow form through a container query. With `numberOfMonths > 1` the month panels sit side by side while they fit and stack vertically when the container cannot hold them.

## 5. A11y

- APG grid pattern: one tab stop, arrow navigation, `aria-selected` for selection, `aria-current="date"` for today, `aria-disabled` for unavailable days.
- Month heading and weekday headers are announced (columnheader aria-labels).
- `prefers-reduced-motion` covers transitions (file 02); focus ring via `--fkc-focus-ring`.
- `forced-colors` keeps the selected day distinguishable with `Highlight`/`HighlightText`, since selection is carried by colour alone.

## 6. Required tests

Grid structure (roles, 42 cells, 6 rows, 7 columnheaders with locale names); month heading via Intl; single tabindex=0; aria-selected/current; full keyboard map (arrows, PageUp/Down, Shift+PageUp/Down, Home/End); view follows focus across month boundary; disabled skipping + Enter no-op; min/max bounds; nav labels from context; Today button; showWeekNumbers rowheaders; outside-month flag; firstDayOfWeek=0 starts on Sunday; cleared value returns to today; month jump lands on the nearest enabled day; toolbar navigation keeps the tab stop in the visible month; RTL chevrons mirror; fluid seven-column grid and `--fkc-calendar-cell-min`; container query for narrow weekday labels and stacked months; `numberOfMonths` renders consecutive grids; 280px overflow guards and token sizes in the CSS; forced-colors selection.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the APG pattern descriptions and the accepted ADR-0003",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/date-picker-dialog/",
    "https://www.w3.org/WAI/ARIA/apg/patterns/grid/"
  ],
  "assistedBy": null
}
```
