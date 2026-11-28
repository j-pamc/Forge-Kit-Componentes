# Spec: DateRangePicker — deprecated

> **Moved to [DatePicker](./DatePicker.md) `mode="range"` (T1020).** DateRangePicker is now a
> thin, deprecated wrapper around `<DatePicker mode="range" … />`; keep using this page only for
> the old prop mapping (`presets` with `start`/`end`, `fkc-date-range-picker` class aliases).

- Tier: A (Núcleo) · configKey: `components.defaults.DateRangePicker`
- Spec source: ADR-0003; APG date picker dialog for the shared calendar
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/DateRangePicker/component.json`
- Composes: the date-kit helpers shared with `DatePicker` (`localeShape`, `segmentsFrom`, `assemble`) + `Calendar` + `Popover`

## 1. Purpose

Range field: two typeable segment fields (start, end) in the locale order plus **one shared calendar** for the two-click range flow.

## 2. Structure DOM

```html
<div class="fkc-date-range-picker" data-fkc-invalid data-fkc-disabled data-fkc-inline>
  <div class="fkc-date-range-picker__fields" role="group" aria-label="Reservation dates">
    <div class="fkc-date-range-picker__field" data-fkc-field="start" role="group" aria-label="Start date">
      …3 segments (day/month/year in locale order)…
      <button class="fkc-date-picker__toggle" aria-label="Choose date">…</button>
    </div>
    <div class="fkc-divider" role="separator" aria-orientation="vertical"></div>  <!-- Divider component -->
    <div class="fkc-date-range-picker__field" data-fkc-field="end" role="group" aria-label="End date">
      …3 segments…
      <button class="fkc-date-picker__toggle" aria-label="Choose date">…</button>
    </div>
    <button class="fkc-date-range-picker__clear" aria-label="Clear">×</button>          <!-- clearable + value -->
  </div>
  <div class="fkc-date-range-picker__presets" role="group">                            <!-- only with presets -->
    <button class="fkc-date-range-picker__preset">Next 7 days</button>                 <!-- label from the consumer -->
  </div>
  <!-- popover: one Calendar (or inline, rule 9) -->
</div>
```

Parts: `root`, `fields`, `field`, `preset`, `presets`, `clear`, `panel`. Reused parts from DatePicker (`segment`, `separator`, `toggle`) keep their classes.
Attributes: `data-fkc-invalid`, `data-fkc-disabled`, `data-fkc-inline`, `data-fkc-readonly`, `data-fkc-field` (`start|end` on each field — structural query hook, not a style selector).

**Field labels** come from `datepicker.start` / `datepicker.end` (new keys); segment labels reuse `datepicker.day/month/year`. The outer `label` prop names the whole group.

## 3. Props

```ts
value?: { start: ISODate | null; end: ISODate | null }
onChange?: (value: { start: ISODate | null; end: ISODate | null }) => void
presets?: { label: string; start: ISODate; end: ISODate }[]   // consumer copy, no keys of ours
inline?: boolean          // calendar always visible, no popover
clearable?: boolean (true) · disabled?: boolean · locale? · label? · today?
min/max? · disabledDates? · disabledDays? · firstDayOfWeek? · showWeekNumbers?
texts?: { open?, clear?, start?, end?, day?, month?, year? }
```

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| hint | string | — | Help text rendered after the control and linked by `aria-describedby` |
| error | boolean \| string | — | Marks the control invalid; a string is also used as the message when `errorMessage` is absent |
| errorMessage | string | — | Visible error message; takes precedence over the `error` string |
| required | boolean | false | Native `required` on the segments and the shared `*` marker on the label |
| name | string | — | Hidden inputs submit the ISO start and end dates under the repeated name |
| readOnly | boolean | false | Value can be read, focused and copied; no change handler runs; `readOnly` on the segments, `aria-readonly` on the groups and `data-fkc-readonly` on the root |

## 4. Behaviour (testable rules)

1. **Two fields, one identity:** each field is a `role="group"` named by `datepicker.start`/`datepicker.end`; segments follow the locale order (shared `localeShape` with DatePicker).
2. **Strict typing per field:** same rules as DatePicker (digits only, caps, 4-digit year, never self-correcting). **Cross-field rule:** committing a value that would make `start > end` sets the visible error on that field (`aria-invalid` + root `data-fkc-invalid`) and does **not** call `onChange`.
3. **Two-click range flow (shared calendar):** opening the calendar sets the picking mode from the field whose toggle was used —
   - from **start**: first click sets `start := D` and clears `end` if `end < D` (order is never broken), the popover stays open picking the end; second click sets `end := D` when `D >= start`, otherwise `start := D` (the range widens), and closes;
   - from **end**: a single click sets `end := D` when `D >= start`, otherwise `start := D` with `end` unchanged (the range widens), and closes.
   Every accepted step calls `onChange` with the full value.
4. **Focus:** opening moves focus into the calendar's active day; after the final pick, focus returns to the field that changed (APG dialog).
5. **Escape** on segments reverts that field to the committed value; `Escape`/outside click in the popover closes it (LayerStack, focus back to the toggle).
6. **Clear** (clearable + any value) → `onChange({ start: null, end: null })`, both fields emptied, popover closed.
7. **Presets:** clicking one calls `onChange` with the preset's range and fills both fields; presets carry **consumer** labels (no keys of ours).
8. **Disabled:** all segments/toggles disabled, no popover.
9. **`inline`:** the calendar renders in the panel without a popover (`data-fkc-inline`), always visible; toggle buttons hidden.
10. **Bounds/`disabledDates`/`disabledDays`/`firstDayOfWeek`/`showWeekNumbers`** forwarded to `Calendar`.
11. A disabled control ignores presets, clear and calendar picks (their buttons are disabled). Picking the end with no start starts the range (no end-only value is reported). Clear keeps focus in the first field.

## 5. A11y

- Group semantics on both fields and on the whole control; segment names from the keys above.
- The vertical `Divider` between the fields is the visual/semantic separator (no text of ours).
- Error state via `aria-invalid`; range order is never conveyed by colour alone (the values themselves are the source).

## 6. Required tests

Locale order + labels (pt-AO and context override); typing a valid start and end commits both with `onChange` full values; `start > end` typing → error + no onChange; two-click flow from the start toggle (open → pick → still open → pick → closed, focus back); single-click flow from the end toggle with re-anchoring; Escape revert per field; clear; presets fill both fields; disabled; `inline` renders the grid without popover and hides toggles; min/max/`disabledDays` forwarded.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; built from the accepted ADR-0003, our DatePicker/Calendar specs and the APG pattern description",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/date-picker-dialog/"
  ],
  "assistedBy": null
}
```
