# Spec: Sparkline

> **@deprecated** Use the compact mode of `Charts` (`compact`) described in `spec/components/Charts.md`. Sparkline is a thin wrapper that maps every prop onto Charts and will be removed in the next major version.

- Tier: B · configKey: `components.defaults.Sparkline`
- Spec source: WAI-ARIA `img` role with an accessible name; WCAG 1.1.1 text alternative; WCAG 1.4.1 use of colour
- Status: approved for implementation (2026-11-17)
- Contract: `packages/react/src/Sparkline/component.json`
- Entry: `@forgekc/react/charts` (ADR-0006)
- Primitives: Scale (P17): `linearScale`, `lttb` from `@forgekc/behaviors`

## 1. Purpose

A word-sized chart of one series that sits inside text, a table cell or a card, without axes, legend or interaction.

## 2. Props

`values: number[]` (required) · `label: string` (required, what the series is; the accessible name starts with it) · `type?: 'line' | 'area' | 'bar'` (default `line`) · `width?: number` (px, default 120) · `height?: number` (px, default 32) · `formatValue?: (value: number) => string` · `maxPoints?: number` (default 120).

## 3. Behaviour (testable rules)

1. Renders an `svg` with `role="img"` and an `aria-label` made from the `charts.sparkline` text: the label, the number of values, the first and last value and the lowest and highest value, each formatted by `formatValue`. The marks inside are hidden from assistive technology.
2. Values that are not finite numbers are ignored. With no finite value it renders the `charts.empty` text in a `span` and no svg.
3. The vertical scale comes from the lowest and highest value (zero is included for `bar`); a series with a single distinct value is drawn as a flat line at mid height.
4. `line` and `area` draw one path scaled with `linearScale`; the last point carries a marker shape so the end of the series is visible without colour. `bar` draws one rect per value; negative values hang below the zero line.
5. More values than `maxPoints` are reduced with `lttb` before drawing; the accessible name still counts, and reports the extremes of, the full series.
6. The svg is `display: inline-block`, sized by `width` and `height` in px through custom properties and limited by `max-inline-size: 100%`, so it never overflows its container. It is not focusable and has no tooltip.
7. Under `forced-colors: active` the stroke and fill use system colours.

## 4. A11y

The sparkline is a single image whose name states what it shows and its extremes; nothing inside is announced twice. It is decorative detail for sighted users and carries no information the name does not.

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
