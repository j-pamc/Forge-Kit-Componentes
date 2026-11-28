# Spec: EmptyState

- Tier: A (Núcleo) · configKey: `components.defaults.EmptyState`
- Spec source: own conventions
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/EmptyState/component.json`

## 1. Purpose

The "nothing to show" block: no data, no search results, an error, offline, or a custom message — with optional actions.

## 2. Structure DOM

```html
<div class="fkc-empty-state" data-fkc-variant="no-results">
  <span class="fkc-empty-state__illustration" aria-hidden="true">…icon…</span>
  <div class="fkc-empty-state__content">
    <p class="fkc-empty-state__title">No results</p>              <!-- empty.<variant> by default -->
    <p class="fkc-empty-state__description">Try a different search.</p>
    <div class="fkc-empty-state__actions">
      <button class="fkc-empty-state__action">Clear filters</button>
      <button class="fkc-empty-state__secondary">Learn more</button>
    </div>
  </div>
</div>
```

Parts: `root`, `illustration`, `content`, `title`, `description`, `actions`, `action`, `secondary`.
Attributes: `data-fkc-variant` (no-data | no-results | error | offline | custom).

## 3. Props

`variant?` ('no-data') · `title?` (defaults to `empty.<variant>`; **required in practice for `custom`**) · `description?` · `illustration?` (ReactNode; defaults to our own icon per variant) · `action?` (ReactNode) · `secondaryAction?` (ReactNode) · `className?`.

## 4. Behaviour (testable rules)

1. **Default title per variant** from `empty.noData` / `empty.noResults` / `empty.error` / `empty.offline` (i18n through the provider); `custom` renders no title unless one is given (no invented copy).
2. **Default illustration** from the own icon set, `aria-hidden` (decorative — the title carries the message): no-data → `home`, no-results → `search`, error → `alert`, offline → `info`, custom → none.
3. **Explicit `title`/`description` always win** over the defaults.
4. **Actions** render in `.fkc-empty-state__actions` as consumer content (no copy of ours).
5. **No loose strings** — only the four `empty.*` keys.
6. The built-in variant icon is decorative (`aria-hidden`); a custom `illustration` keeps the accessibility the caller gave it. Title and description wrap long words and the block can shrink inside a narrow parent.

## 5. A11y

- Static content: no live role (the consumer announces it if it appears dynamically).
- The illustration is decorative; the title is real text; buttons keep their own names.

## 6. Required tests

Default title per variant via context; explicit title/description win; custom without title renders none; default illustration per variant + custom without one; illustration override; action + secondaryAction slots; variant attribute.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the A32 contract",
  "referencesConsulted": [],
  "assistedBy": null
}
```
