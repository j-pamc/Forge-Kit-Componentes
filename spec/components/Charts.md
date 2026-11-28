# Spec: Charts

- Tier: B · configKey: `components.defaults.Charts`
- Spec source: WAI-ARIA labelled group of images with accessible names; WCAG 1.4.1 use of colour; WCAG 1.1.1 text alternative
- Status: rebuilt for the visual lot, V1 (2026-11-17); replaces the approved flat API of 2026-11-14 (the API may break, nothing is published yet)
- Contract: `packages/react/src/Charts/component.json`
- Entry: `@forgekc/react/charts` (ADR-0006), no longer exported from `@forgekc/react`
- Primitives: Scale (P17): `niceTicks`, `linearScale`, `lttb` from `@forgekc/behaviors`

## 1. Purpose

Own SVG charts (bar, line, area, pie, donut, scatter and combo) over a table of rows, with a data table alternative, loading and error states, CSV and SVG export, and no chart library.

## 2. Props

`type: 'bar' | 'line' | 'area' | 'pie' | 'donut' | 'scatter' | 'combo'` (required) · `data: Array<Record<string, unknown>>` (required, one row per category or point) · `x: string` (required, the field that names the category; for a scatter, the numeric x field) · `y: string | string[]` (required, the numeric field of each series) · `series?: Array<{ key: string; label?: string; type?: 'bar' | 'line' | 'area' }>` (label and, for a combo, the drawing type of each `y` field; a combo defaults to bars for the first series and lines for the others) · `title: string` (required, visible caption and accessible name) · `description?: string` (text summary of the trend) · `height?: number` (px; compact view height when `compact`, default 32) · `compact?: boolean` (default false) · `width?: number` (compact view width in px, default 120) · `axes?: { x?: { label?: string }; y?: { label?: string; min?: number; max?: number; ticks?: number } }` · `legend?: boolean` (default true) · `showTable?: boolean` (default false; also renders the data table visibly) · `formatValue?: (value: number) => string` · `maxPoints?: number` (default 500 in full mode, 120 in compact mode) · `states?: { loading?: boolean; error?: boolean | string }` · `export?: boolean | Array<'csv' | 'svg'>` (default false; true means both).

## 3. Behaviour (testable rules)

1. Renders a `figure` with an `svg` that has `role="group"`, `aria-labelledby` pointing at the title and `aria-describedby` at the description; each mark is an image with its own accessible label. Series use the tokens `--fkc-chart-series-1` to `-8` and distinct marker shapes or fill patterns, so colour is never the only cue.
2. The series are the `y` fields in order, labelled by `series[].label` or the field name. Row values that are not finite numbers are skipped: the mark is not drawn and the table cell is empty.
3. A data table lists every drawn value by category and series. It is visually hidden by default and visible with `showTable`. A pie or donut draws the first series only and the table lists that same series, so assistive technology never receives values the chart does not draw.
4. Axes use Scale. The value axis comes from `niceTicks` over the data (bars and areas always include zero), widened by `axes.y.min` and `axes.y.max` when given; `axes.y.ticks` is the requested tick count (default 4). Negative values are drawn below the zero line and reported with their sign in marks, tooltip, legend and table. A pie or donut ignores values below zero. A scatter also scales its x axis with `niceTicks`.
5. The svg uses a `viewBox` and `width="100%"`, never overflows and respects `height`; the first and last category labels of a line or area chart are anchored inward so a long label stays inside the drawing. `axes.x.label` and `axes.y.label` are drawn as axis titles.
6. A donut is a pie with a hole; its legend carries values and percentages like the pie. A combo draws bars and lines on the same category axis and the same value axis; a scatter draws one marker per row with the shape of its series.
7. Hovering or focusing a data point writes its value into a `role="status"` tooltip text region, and focus shows the same text as hover. A chart is a single tab stop: arrow keys move between marks, Home and End jump to the first and last mark, and a mark without a value (a zero pie slice) is not focusable. The tooltip clears when the data changes.
8. `maxPoints`: when a line, area, scatter or combo has more rows than `maxPoints`, the first series is reduced with `lttb` and every series draws the rows that survive. The chart then exposes `data-fkc-sampled` and shows the text `charts.sampled` ("Showing {shown} of {total} points"); the table lists the drawn rows and CSV export always contains every row. Bar, pie and donut are never reduced.
9. `states.loading` shows the `charts.loading` text with `aria-busy="true"` instead of the svg; `states.error` shows its message (`true` shows `charts.error`) in a `role="alert"` instead of the svg; error wins over loading, and both win over empty. Empty data (no rows, no series, or a pie with no positive value) renders the `charts.empty` text instead of an svg.
10. `export` renders a toolbar named by `charts.export` with one button per format: `csv` downloads the rows with a header line of the series labels, escaping quotes, commas and line breaks and prefixing cells that start with `=`, `+`, `-` or `@` with a single quote; `svg` downloads the drawn svg. The buttons are not shown in the loading, error and empty states.
11. Under `prefers-reduced-motion: reduce` the entry animation is off. Under `forced-colors: active` the pattern detail is painted with system colours (`CanvasText` on `Canvas`) so series stay apart when the palette is remapped.

## 4. A11y

The chart is a labelled group of images with a title and a description. The data table is the complete text alternative, so every drawn value stays available to assistive technology even when the visual marks are not. Colour is reinforced by shapes and patterns, never by colour alone; the tooltip is announced through a polite status region and an error through an alert. Axis titles and tick labels are decoration for the group, the table carries the same information.

## 5. Not in this version

Stacked series, a secondary value axis, zoom and pan of the plot, PNG export and live data streaming are not implemented.

## 6. Compact mode (merged Sparkline)

With `compact`, Charts draws the first `y` field as a word-sized, labelled image: no axes, no legend, no interaction. The accessible name comes from `charts.sparkline` ("{label}: {count} values, from {first} to {last}, lowest {min}, highest {max}") built from the finite values, all formatted by `formatValue`; the marks inside the `svg` are hidden from assistive technology. `line` and `area` draw a path from `linearScale` (with `lttb` reduction above `maxPoints`), `bar` draws one rect per value above a zero line, and the last point of a line or area carries the marker so the end is visible without colour. With no finite value it renders the `charts.empty` text in a span and no svg. The svg is sized by `--fkc-sparkline-width` / `--fkc-sparkline-height`, limited by `max-inline-size: 100%`, and keeps the legacy `fkc-sparkline*` classes as aliases for one major version. `Sparkline` is now a thin, deprecated wrapper over this mode.

Example:

```tsx
<Charts
  compact
  type="line"
  title="Visits"
  data={[
    { index: 0, value: 3 },
    { index: 1, value: 9 },
    { index: 2, value: 1 }
  ]}
  x="index"
  y="value"
/>
```

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-17",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
