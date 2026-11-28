# Spec: Carousel

- Tier: A (Núcleo) · configKey: `components.defaults.Carousel`
- Spec source: APG carousel pattern; WCAG 2.2.2 pause, stop, hide
- Status: approved for implementation (2026-11-13)
- Contract: `packages/react/src/Carousel/component.json`

## 1. Purpose

A set of slides the user moves through with scroll-snap, buttons, keyboard and optional auto-play.

## 2. Props

`slides: Array<{ id: string; content?: ReactNode; image?: string; alt?: string; thumbnail?: string; label?: string; caption?: ReactNode }>` (required) · `aspectRatio?: string` (slide box ratio, e.g. `"16 / 9"` (default) or `"4 / 3"`) · `index?: number` (controlled) · `defaultIndex?: number` · `onChange?: (index: number) => void` · `autoPlay?: boolean` (false) · `interval?: number` (ms, 5000) · `loop?: boolean` (false) · `showControls?: boolean` (true) · `showIndicators?: boolean` (true) · `thumbnails?: boolean` (false) · `fit?: 'contain' | 'cover'` ('cover') · `fullscreen?: boolean` (false) · `label?: string` (accessible name of the region) · `texts?: { previous?, next?, slide?, image?, close?, fullscreen?, pause?, play? }`.

English defaults: previous “Previous”, next “Next”, slide “Slide {current} of {total}”, pause “Pause” and play “Play”. `texts.slide` replaces `{current}` with the 1-based position and `{total}` with the number of slides. A slide `label` overrides its default accessible name; an optional `caption` is shown at the bottom of that slide over a scrim. Each slide carries either an `image` URL or `content`; `alt` is required whenever `image` is set (the type enforces it). The image fills the slide with `object-fit: cover`, decoded asynchronously, loaded eagerly for the current and next slide and lazily for the rest; `content`, when both are present, is rendered over the image. `aspectRatio` accepts plain numeric ratios only; any other value falls back to `"16 / 9"`.

## 3. Behaviour (testable rules)

1. Root is a `section` with `aria-roledescription="carousel"` and `aria-label`: an `aria-label` passed through the remaining attributes wins over `label`, which wins over the `carousel.label` registry entry; each slide is a group with `aria-roledescription="slide"` and the name “Slide N of M” from `texts`; slides sit in a horizontally scrolling scroll-snap track (no JS animation required).
2. Previous and Next are real buttons (disabled at the ends unless `loop`); ArrowLeft/ArrowRight on the focused carousel change the slide (mirrored under `dir=rtl`); indicators are buttons with `aria-current`.
3. Auto-play never starts under `prefers-reduced-motion`; it pauses on hover, on focus inside and when the page is hidden; a pause/play button is shown whenever `autoPlay` is on, and turning `autoPlay` off and on again resumes from the playing state; the live region is `polite` whenever the timer is not running and `off` while it runs.
4. Only the current slide is exposed to assistive technology when the layout shows one slide at a time (the others get `inert`).
5. The component never exceeds its container width (`max-inline-size: 100%` and `min-inline-size: 0` on the root and the track).
6. Moving to another slide scrolls it into view at the inline start; the scroll is smooth unless `prefers-reduced-motion: reduce` is set, when it jumps without animation.
7. The stored index follows the slides: when the list shrinks the index is clamped, so a list that grows again opens on that slide and not on a stale one. With no slides the track is not a tab stop and the live region is empty.
8. The track is a tab stop with a `:focus-visible` ring drawn inside the scroll box, and the root does not clip the focus ring of the edge controls.
9. Embedded images and videos never exceed the slide width (`max-inline-size: 100%`, `block-size: auto`).
10. In forced-colors mode the indicator dot keeps a system colour (`CanvasText`, and `Highlight` for the current slide), so the position does not rely on the remapped palette.

## 4. A11y

The region and every slide carry an explicit accessible name and a roledescription, so screen readers announce the carousel structure and the position in the set; a caller `aria-label` takes precedence over the registry name. Keyboard users can move with ArrowLeft/ArrowRight, including in right-to-left layouts, and every control is a native button with `aria-current` on the active indicator. `inert` removes the off-screen slides from the accessibility tree while keeping the visible slide fully interactive. Auto-play honours `prefers-reduced-motion`, pauses on hover, focus and page hide, and always offers a pause/play control (WCAG 2.2.2). An `aria-live` region announces the new slide only when the timer is not running, avoiding a stream of announcements during automatic changes; it is visually hidden, never `display: none`. The indicator position is painted with a colour that carries meaning, so forced-colors mode remaps it to a system colour and the current dot stays distinguishable.

## 5. Gallery mode (merged Galleria)

`thumbnails`, `fit` and `fullscreen` carry the former Galleria features into Carousel, so the two components are no longer separate. Gallery mode shows a scrollable thumbnail strip whose active button has a ring and `aria-current="true"`, a caption and a `current / total` counter under the stage, a `data-fkc-fit` stage that honours `contain` or `cover`, and a fullscreen button that opens the same slides in a fullscreen `Dialog`. Selecting a thumbnail or using Home, End or an arrow key reveals the active thumbnail with `scrollIntoView`; auto-play and swipes do not move the strip. In gallery mode the live region uses `texts.image` ("Image {current} of {total}"), the overlaid slide caption moves to the caption row, indicators are omitted, and the root sets both `--fkc-carousel-aspect-ratio` and the legacy `--fkc-galleria-aspect-ratio` custom property (so existing consumer CSS keeps working for one major version).

Example:

```tsx
<Carousel
  label="Photos"
  slides={[
    { id: 'a', image: '/a.svg', alt: 'First', caption: 'First photo' },
    { id: 'b', image: '/b.svg', alt: 'Second', thumbnail: '/b-thumb.svg' }
  ]}
  thumbnails
  fit="contain"
  fullscreen
  aspectRatio="4 / 3"
/>
```

`Galleria` is now a thin, deprecated wrapper over this mode; see `spec/components/Galleria.md`.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/carousel/",
    "https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html"
  ],
  "assistedBy": null
}
```
