# Spec: Skeleton

- Tier: A (Núcleo) · configKey: `components.defaults.Skeleton`
- Spec source: file 05 A29 (loading UX rules from file 06, section 4)
- Status: approved for implementation (2026-11-08); unified presets (M1)
- Contract: `packages/react/src/Skeleton/component.json`

## 1. Purpose

Shape-mirroring loading placeholder shown when content will take >300 ms (file 06). Always decorative: the *container* carries `aria-busy` (consumer), the skeleton itself is hidden from AT. One component (`Skeleton`) renders every loading arrangement via `preset`; the old compound names are deprecated wrappers.

## 2. Structure DOM

Primitive presets (`text`, `circle`, `rect`) paint one `.fkc-skeleton` per line:

```html
<span class="fkc-skeleton" data-fkc-variant="text|circle|rect" data-fkc-preset="…" data-fkc-static aria-hidden="true" />
```

Composite presets arrange the same primitive:

- `card` → `.fkc-skeleton__card` with a 16/9 `.fkc-skeleton__media` block, a `.fkc-skeleton__title` line, then text lines (and an optional `.fkc-skeleton__avatar` circle).
- `list` → `.fkc-skeleton__list` with `.fkc-skeleton__row` rows; each row has an optional avatar circle and `.fkc-skeleton__lines` containing two `.fkc-skeleton__line` boxes by default.
- `table-row` → `<tr>` elements (place inside `<tbody>`) with `columns` `<td>` cells per row and `.fkc-skeleton__cell` primitives of varied widths.

Parts: `root`, `card`, `list`, `row`, `lines`, `line`, `title`, `media`, `avatar`, `cell`. Attributes: `data-fkc-variant`, `data-fkc-preset`, `data-fkc-static`.

## 3. Props

**Skeleton:** `preset?: 'text' | 'circle' | 'rect' | 'card' | 'list' | 'table-row'` (`text`) · `lines?: number` (text boxes; text lines after media/title for `card`; lines per row for `list`) · `rows?: number` (`list` 4, `table-row` 3) · `columns?: number` (`table-row` 4) · `avatar?: boolean` (`list` / `card`) · `width?: string` (inline-size) · `height?: string` · `radius?: string` · `animated?: boolean` (true; false → `data-fkc-static`) · `className?: string`.

`variant?: 'text' | 'rect' | 'circle'` and `animation?: boolean` remain as deprecated aliases of `preset` and `animated`.

**Deprecated wrappers:** `SkeletonCard` (`lines?: number`), `SkeletonList` (`lines?: number`) and `SkeletonTableRow` (`rows?: number`, `columns?: number`) render `<Skeleton preset=…>` and keep their old counts and aliases. The docs catalogue no longer lists them: their slugs redirect to `/docs/components/skeleton`.

## 4. Behaviour (testable rules)

1. Root (and every primitive) is always `aria-hidden="true"` (never announced).
2. `preset` → `data-fkc-preset`; the underlying primitive → `data-fkc-variant` selecting token geometry (`--fkc-skeleton-*` radius/heights); `circle` uses `border-radius: var(--fkc-radius-full)`.
3. `animated={false}` (or deprecated `animation={false}`) renders `data-fkc-static`: the shimmer stops. Under `prefers-reduced-motion: reduce` the shimmer is static too.
4. The animation is a soft shimmer — a moving `linear-gradient` highlight over `--fkc-skeleton-duration` (1.4s) — not a pulse. Every size in CSS comes from tokens; borders use `--fkc-stroke-1` (never a literal `1px`).
5. `circle` uses the requested `width` for both inline and block size; `radius` overrides `border-radius` on primitive presets.
6. `card` paints a 16/9 media block, a title line and text lines; `list` paints rows of optional avatar + two text lines; `table-row` paints `columns` cells with varied widths inside `<tr>`.
7. Counts are whole, finite and non-negative: a runaway count is capped (`lines`/`rows` 50/100, `columns` 20), and a count below one paints nothing.

## 5. A11y

- Decorative by design: never focusable, never announced; consumers put `aria-busy` on the region.
- No information conveyed (it mirrors structure only).

## 6. Required tests

aria-hidden always; preset/variant attributes; animated flag and reduced-motion CSS; custom width/height/radius in style; circle square; one test per preset's structure (text lines, rect, circle, card media/title/lines, list rows/avatar/lines, table cells and varied widths); deprecated wrappers keep their counts and render the matching preset.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html"],
  "assistedBy": null
}
```
