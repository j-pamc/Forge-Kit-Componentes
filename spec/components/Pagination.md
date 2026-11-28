# Spec: Pagination

- Tier: A (Núcleo) · configKey: `components.defaults.Pagination`
- Spec source: APG nav pagination practices
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/Pagination/component.json`

## 1. Purpose

Page navigation with a windowed list (`siblings`, `boundaries`), page-size options and a live announcement of the current page.

## 2. Structure DOM

```html
<nav class="fkc-pagination">
  <button class="fkc-pagination__prev" aria-label="Previous" disabled>‹</button>
  <ul class="fkc-pagination__list">
    <li class="fkc-pagination__item"><button class="fkc-pagination__page" aria-current="page">1</button></li>
    <li class="fkc-pagination__item" aria-hidden="true"><span class="fkc-pagination__ellipsis">…</span></li>
  </ul>
  <button class="fkc-pagination__next" aria-label="Next">›</button>
  <div class="fkc-select fkc-pagination__size" data-fkc-size="sm">   <!-- only with pageSizeOptions -->
    <span class="fkc-select__wrap">
      <button type="button" class="fkc-select__trigger" role="combobox" aria-label="Rows per page">10</button>
    </span>
  </div>
  <span class="fkc-pagination__total">Total: 120</span>  <!-- showTotal -->
  <span class="fkc-pagination__status" aria-live="polite">Page 1 of 12</span>   <!-- visually hidden -->
</nav>
```

Parts: `root`, `list`, `item`, `page`, `prev`, `next`, `ellipsis`, `size` (the library `Select` root), `total`, `status`.
Attributes: `data-fkc-current` (page number — informational mirror for tests/consumers, not a style hook), `data-fkc-compact` (style hook while compact).

## 3. Props

`total` · `page` · `pageSize?` (10) · `pageSizeOptions?: number[]` · `onChange(page)` · `onPageSizeChange?(size)` · `siblings?` (1) · `boundaries?` (1) · `compact?` (false — CSS also collapses automatically under `sm`) · `showTotal?` (false) · `hasNext?` (unknown total, see rule 8) · `label?` (nav name).

## 4. Behaviour (testable rules)

1. **Window algorithm:** always `boundaries` pages at each end plus `siblings` around the current page; the gaps become `…` items (aria-hidden, not focusable); `page` is clamped to `1..pages` (`pages = max(1, ceil(total / pageSize))`).
2. **Disabled ends:** prev/next render `disabled` at the bounds (and never call `onChange`).
3. **Page buttons:** the current page carries `aria-current="page"`; the accessible name of each page button is `pagination.page` + number + `pagination.of` + pages ("Page 1 of 12"); clicking calls `onChange`.
4. **Live region:** `.fkc-pagination__status` (`aria-live="polite"`, visually hidden) repeats "Page X of Y" so the change is announced (A23 "aria-live region announces the page").
5. **`showTotal`** renders `pagination.total` + ": " + total; **`pageSizeOptions`** renders a native `<select>` named by `pagination.pageSize` (an unnamed control fails axe `select-name`) calling `onPageSizeChange` (changing the size resets to page 1 — the caller decides, we just report the size).
6. **Compact:** the `compact` prop sets `data-fkc-compact`; the **automatic** `sm` collapse (hiding every page but the current one) is pure CSS via a media query — no JS viewport listeners (rule: the component mirrors the prop, CSS handles the container).
7. **No loose strings** beyond the five message keys.
8. **Unknown total (`hasNext`):** when `hasNext` is a boolean the total is unknown (cursor paging). Only Previous, the current page number and Next render; Next is disabled unless `hasNext` is true; the status reads `pagination.page` + the number without `pagination.of`; `showTotal` is ignored.
9. A `pageSize` of 0 or less is treated as 1 (no `Infinity` page), and the chevrons are directional (they mirror in right-to-left).

## 5. A11y

- `nav` landmark (named by `label` or `pagination`… default from `pagination.page`? — no: `label` prop, default `Pagination` with TODO T3.5) with real buttons; current page announced via `aria-current` **and** the live region.
- Ellipses are decorative (`aria-hidden`); disabled buttons are `disabled` (not focusable).

## 6. Required tests

window maths (siblings/boundaries/ellipses) and clamping; disabled ends; aria-current + page names ("Page 1 of 12"); live region text updates; showTotal; pageSize select calls onPageSizeChange; compact attribute; onChange only for real pages; default nav label.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the A23 contract and WAI-ARIA nav practices",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/"],
  "assistedBy": null
}
```
