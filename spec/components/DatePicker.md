# Spec: DatePicker

- Tier: A (Núcleo) · configKey: `components.defaults.DatePicker`
- Spec source: APG Date Picker Dialog; ADR-0003 (ISO dates, `Intl`, visible error on invalid input)
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/DatePicker/component.json`
- Composes: the internal `CalendarGrid` + `Popover`/`@forgekc/behaviors` Positioner + `@forgekc/core` date kit

## 1. Purpose

Date field for forms: three typeable segments (day, month, year) in the **locale's numeric order**, plus a calendar in a popover. Identity is always the civil ISO day (ADR-0003).

## 2. Structure DOM

```html
<div class="fkc-date-picker" data-fkc-invalid data-fkc-disabled>
  <div class="fkc-date-picker__wrap">
    <input class="fkc-date-picker__segment" data-fkc-part="day"   aria-label="Day"   inputmode="numeric" maxlength="2" value="08" aria-invalid />
    <span  class="fkc-date-picker__separator" aria-hidden="true">/</span>   <!-- from Intl, locale order -->
    <input class="fkc-date-picker__segment" data-fkc-part="month" aria-label="Month" inputmode="numeric" maxlength="2" value="11" />
    <span  class="fkc-date-picker__separator" aria-hidden="true">/</span>
    <input class="fkc-date-picker__segment" data-fkc-part="year"  aria-label="Year"  inputmode="numeric" maxlength="4" value="2026" />
    <button class="fkc-date-picker__toggle" aria-label="Choose date">…calendar icon…</button>
    <button class="fkc-date-picker__clear"  aria-label="Clear">×</button>   <!-- only with a value and clearable -->
  </div>
  <!-- open: Popover(role=dialog) > CalendarGrid -->
</div>
```

Parts: `root`, `wrap`, `segment`, `separator`, `toggle`, `clear`.
Attributes: `data-fkc-part` (`day|month|year`), `data-fkc-open`, `data-fkc-invalid`, `data-fkc-disabled`, `data-fkc-readonly`.

**Segment order and separators come from `Intl`** (`formatToParts` with `year/month/day: numeric`): `en` → `MM/DD/YYYY`, `pt-AO` → `DD/MM/YYYY`, `de` → `DD.MM.YYYY`. The DOM order follows the locale, so focus order matches reading order.

## 3. Props

`value?: ISODate | null` · `onChange?: (date: ISODate | null) => void` (null = cleared) · `today?` · `min/max?` · `disabledDates?` · `disabledDays?` · `firstDayOfWeek?` · `showWeekNumbers?` · `locale?` · `clearable?` (true) · `disabled?` · `label?` (group name; otherwise the three segment labels are the names) · `texts?: { open?, clear?, day?, month?, year? }` · the Calendar subset (`defaultMonth`, `onChange` is internal).

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| hint | string | — | Help text rendered after the control and linked by `aria-describedby` |
| required | boolean | false | Native `required` on the segments and the shared `*` marker on the label |
| name | string | — | Hidden input submits the selected ISO date (empty when cleared) |
| readOnly | boolean | false | Value can be read, focused and copied; no change handler runs; `readOnly` on the segments, `aria-readonly` on the group and `data-fkc-readonly` on the root |

## 4. Behaviour (testable rules)

1. **Segments are strict:** digits only, capped (day/month 2, year 4); a year with fewer than 4 digits never completes. **Invalid input is never silently self-corrected** (ADR-0003): the offending segments get `aria-invalid="true"` + the root gets `data-fkc-invalid`, `onChange` is not called.
2. **Auto-advance:** 2 digits typed in day/month and the value in range → focus moves to the next segment; `Backspace` on an empty segment → previous segment; a full valid date (4-digit year) commits on the fly.
3. **Commit points:** `Enter` (any segment) or completing the last segment → if valid: `onChange(iso)`, segments normalised (zero-padded), error cleared. Empty date + `Enter` → `onChange(null)`.
4. **`Escape`** on the segments reverts them to the last committed value (the explicit undo of a bad edit).
5. **Clear** (only when `clearable` and a value exists) → `onChange(null)`, segments emptied, popover closed.
6. **Toggle** (`datepicker.open`): `aria-haspopup="dialog"` + `aria-expanded` (from `Popover`), opens the calendar positioned by P7; **focus moves into the calendar's active day** (APG dialog); `Escape`/outside click closes through LayerStack with focus returned to the toggle (WCAG 2.4.3).
7. **Selecting a day** → `onChange(iso)`, segments updated, popover closes, **focus returns to the first segment** (APG date picker dialog).
8. **Disabled:** every segment and the toggle are `disabled`; no popover opens.
9. **Bounds/`disabledDates`/`disabledDays`/`firstDayOfWeek`/`showWeekNumbers`** are forwarded to the calendar unchanged.
10. **No loose strings:** visible text is only the Intl-derived separators and the icons; every user-facing word comes from `texts`/context keys (`datepicker.open`, `datepicker.clear`, `datepicker.day`, `datepicker.month`, `datepicker.year`).
11. A typed date that the calendar would refuse (before `min`, after `max`, or in `disabledDates`) is invalid and is not committed, on Enter and on auto-commit alike. `required` is set on the first segment only, so one native error is raised. A disabled picker has a disabled clear button and closes its popup.

## 5. A11y

- Three named inputs in locale order; `inputmode="numeric"` for the numeric keypad.
- Error state announced via `aria-invalid` (no extra copy needed to be visible: red border + `data-fkc-invalid`).
- Popover is `role="dialog"` with light focus; focus order: segments → toggle → calendar days (roving, single tab stop).

## 6. Required tests

Locale order (en = MDY, pt-AO = DMY) + separators; segment labels from context; value → segments; typing + Enter commits; auto-advance and Backspace navigation; invalid date → no onChange + aria-invalid + root flag; Escape reverts; clear; toggle labels/expanded + open → grid + focus in calendar; day selection → close + focus back on segments; LayerStack Escape closes with focus on toggle; disabled; min/max/`disabledDays` forwarded; 2-digit year never completes.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the APG date picker dialog pattern description and ADR-0003",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/date-picker-dialog/",
    "https://www.ecma-international.org/ecma-402/"
  ]
}
```

## 8. Merged modes (T1020, T1215–T1218)

DatePicker is the only date control. The calendar grid lives in the internal
`CalendarGrid` module and is reused by both modes.

### `mode="single"` (default)

The typeable field plus the popover calendar described in sections 2–4.

```tsx
<DatePicker label="Due date" value={date} onChange={setDate} min="2026-11-01" />
```

### `mode="range"`

Two typeable fields (start/end) sharing one calendar. `value`/`onChange` use
`{ start: ISODate | null; end: ISODate | null }`; the cross-field order rule, two-click flow,
clear and presets follow the same rules as single mode. Range presets use
`{ label: string; value: DateRange }[]` and render beside the calendar.

```tsx
<DatePicker
  mode="range"
  label="Sprint window"
  value={range}
  onChange={setRange}
  presets={[{ label: 'Next 7 days', value: { start: '2026-11-15', end: '2026-11-21' } }]}
/>
```

Hovering a day while a start is set previews the span (`data-fkc-range-preview` on the day
cells, T1218).

### `inline`

`inline` renders the calendar in the page flow without a popover. In **single** mode it renders
the grid only, with no field, segments or toggle. In **range** mode it keeps the two fields and
renders the shared grid beside the presets.

```tsx
<DatePicker inline label="Due date" value={date} onChange={setDate} />
```

### Calendar toolbar and bounds

- T202: the month picker is the library `Select` (native path) and the year uses
  `NumberInput`; no raw `<select>`/`<input type="number">` remains.
- T1215: `firstDayOfWeek` defaults from the locale (`Intl.Locale#weekInfo`, with a small region
  fallback: `en-US` Sunday, most of Europe/Africa Monday). An explicit prop still wins.
- T1216: the year input range comes from `min`/`max` (a 100-year window around today when they
  are absent) instead of the fixed 1900–2100 range.
- T1217: the Today button is disabled when today itself is disabled by
  `min`/`max`/`disabledDates`/`disabledDays`.
- `numberOfMonths` (default 1) draws several months side by side in any mode; they stack when
  the container is narrow. `shortcuts` overrides the calendar's `today` action (`Mod+Shift+C`),
  `false` disables it.
- The old `Calendar` and `DateRangePicker` components were removed: use `<DatePicker inline />`
  and `<DatePicker mode="range" />`.
