# Spec: Timeline

- Tier: A (Core) · configKey: `components.defaults.Timeline`
- Spec source: WAI-ARIA list semantics; own conventions — **never color alone** (WCAG 1.4.1)
- Status: approved for implementation (2026-11-13)
- Machine contract: `packages/react/src/Timeline/component.json`

## 1. Purpose

A vertical list of events in order, each with a time, a title and an optional description.

## 2. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| items | Array<{ id; title; time?; description?; icon?; tone? }> | — | **Required**; `tone` is `neutral`, `success`, `warning` or `danger` |
| label | string | `timeline.label` text | Accessible name of the ordered list |
| align | start \| alternate | start | `alternate` switches sides on wide containers and falls back to one column |
| reverse | boolean | false | Newest first, without mutating the data |

## 3. Behaviour (testable rules)

1. Root is an `ol` with `aria-label` from `label` (provider text → registry default); each event is an `li` with the title, a `time` element (`datetime` only when the time parses as a date) and the description.
2. `tone` sets `data-fkc-tone` on the item and colors a text-free, `aria-hidden` marker; the title always carries the meaning, never the tone alone.
3. `align="alternate"` switches the sides on wide containers and falls back to one column in narrow ones; `reverse` renders the items in reverse order without changing their data.
4. A decorative connector line joins consecutive markers using logical properties, so it mirrors under `dir="rtl"`.
5. A caller `aria-label` names the list in place of the default; `aria-labelledby` replaces the default name.

## 4. A11y

- `ol`/`li` keep the reading order and the event count; the accessible name identifies the list.
- The marker and the connector are `aria-hidden`; icons inside the marker are decorative.
- Tone is never the only information (WCAG 1.4.1) — the visible title states the event.
- Logical CSS properties mirror the layout for RTL; times use the native `time` element when parseable.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
