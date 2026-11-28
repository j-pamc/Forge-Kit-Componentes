# Spec: Logo (deprecated)

> Deprecated: use `<Image variant="logo" />`. This alias forwards every prop to Image and warns once in development. Its behaviour is documented by Image, which now owns the logo mode.

- Tier: A (Núcleo) · configKey: `components.defaults.Logo`
- Spec source: W3C HTML `img` alt; file 05 (Display)
- Status: approved for implementation (2026-11-13)
- Contract: `packages/react/src/Logo/component.json`

## 1. Purpose

Shows a brand logo (PNG, SVG or any image) that switches automatically with the light and dark theme and never overflows its container.

## 2. Structure DOM

```html
<span class="fkc-logo" data-fkc-height="md">
  <img class="fkc-logo__img fkc-logo__light" src="/logo.svg" alt="ForgeKC" loading="lazy" />
  <img class="fkc-logo__img fkc-logo__dark" src="/logo-dark.svg" alt="ForgeKC" loading="lazy" />
</span>
```

With `href`, both images are wrapped in `<a class="fkc-logo__link" href="…">`.

Parts: `root`, `link`, `light`, `dark`. Attributes: `data-fkc-height`.

## 3. Props

`src: string` (required) · `srcDark?: string` · `alt: string` (required) · `height?: 'sm' | 'md' | 'lg' | 'xl'` (md) · `href?: string` · `className?: string`.

## 4. Behaviour (testable rules)

1. Renders both images only when `srcDark` is given, inside a span with class `fkc-logo`; CSS shows the light one by default and the dark one under `[data-mode="dark"]` and under `prefers-color-scheme: dark` when the root has no `data-mode` (same rules as the tokens); the hidden one has `display: none`, so it is not announced.
2. Only one image is exposed to assistive technology at a time; the exposed image carries the `alt` text.
3. Height comes from size tokens (`--fkc-logo-height-*`); `max-inline-size: 100%` and `object-fit: contain` keep the logo inside its container; loading is lazy (no `priority` prop).
4. With `href` the images are wrapped in an anchor; the anchor's name comes from the `alt`.
5. The link focus ring keeps an outline in forced-colors mode.

## 5. A11y

The visible image supplies the accessible name. The inactive theme image is `display: none` (not merely transparent), so screen readers announce the logo once. The link, when present, takes its name from the image `alt`.

## 6. Required tests

Root class and default height; one image without `srcDark` and two with it; theme rules hide the inactive image with `display: none`; `alt` on the shown image; height attribute; width cap and `object-fit`; lazy loading; link name and href; no link without `href`; caller `className`.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://html.spec.whatwg.org/multipage/images.html#alt"],
  "assistedBy": null
}
```
