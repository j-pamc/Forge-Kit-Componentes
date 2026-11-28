# Spec: Galleria

> **@deprecated** Use the Carousel gallery mode (`thumbnails`, `fit`, `fullscreen`) described in `spec/components/Carousel.md`. Galleria is a thin wrapper that maps every prop onto Carousel and will be removed in the next major version.

- Tier: A (Núcleo) · configKey: `components.defaults.Galleria`
- Spec source: WAI-ARIA `role="region"`; WCAG 2.1.1 keyboard; APG carousel navigation
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/Galleria/component.json`

## 1. Purpose

Image gallery with a large view, a caption, previous and next controls, a scrollable thumbnail strip and keyboard navigation.

## 2. Structure DOM

```html
<section class="fkc-galleria" role="region" aria-label="Photos" tabindex="0">
  <div class="fkc-galleria__main">
    <span class="fkc-galleria__media">…Image…</span>
    <p class="fkc-galleria__caption">Caption</p>
    <div class="fkc-galleria__controls">
      <button class="fkc-galleria__previous" aria-label="Previous">…</button>
      <button class="fkc-galleria__next" aria-label="Next">…</button>
    </div>
  </div>
  <ul class="fkc-galleria__thumbnails">
    <li class="fkc-galleria__thumb">
      <button class="fkc-galleria__thumbnail" aria-label="Logo light" aria-current="true">…</button>
    </li>
  </ul>
  <span class="fkc-galleria__live" aria-live="polite" aria-atomic="true">Image 1 of 3</span>
</section>
```

Parts: `root`, `main`, `media`, `caption`, `controls`, `previous`, `next`, `thumbnails`, `thumb`, `thumbnail`, `live`. States: `hover`, `focus-visible`, `disabled`.

## 3. Props

`images: Array<{ id: string; src: string; alt: string; caption?: string; thumbnail?: string }>` (required) · `index?: number` · `defaultIndex?: number` · `onChange?: (index: number) => void` · `label?: string` (accessible name) · `showThumbnails?: boolean` (true) · `texts?: { previous?; next?; image? }`.

## 4. Behaviour (testable rules)

1. Renders a `section` with `role="region"` and `aria-label`, the current image through the Image component, its caption, previous and next buttons, and a thumbnail list of buttons with `aria-current` on the current one and the image `alt` as the name.
2. `ArrowLeft`/`ArrowRight` (mirrored under `dir="rtl"`) on the region change the image; `Home`/`End` go to the first and last; a polite live region announces `Image N of M` from `texts`.
3. The thumbnails scroll inside their own container and the active one is scrolled into view; the component never exceeds its container (`min-inline-size: 0`, `max-inline-size: 100%`, `overflow` contained).
4. Images load lazily except the current one, which is set to eager loading.
5. The remembered position follows a shrinking list (no jump back to a stale index when it grows), an empty gallery is not a tab stop, and the active thumbnail keeps an outline in forced-colors mode.

## 5. A11y

The region has an accessible name (`label` → context `galleria.label` → registry). Thumbnail buttons expose the image text alternative as their name and mark the current item with `aria-current="true"`. Arrow keys follow the writing direction. The live region is polite and atomic, is visually hidden with clip rather than `display: none`, and announces the position after every change. Focus-visible rings use the shared focus token.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/TR/wai-aria-1.2/#region",
    "https://www.w3.org/WAI/ARIA/apg/patterns/carousel/"
  ],
  "assistedBy": null
}
```
