# Spec: ImageIcon (deprecated)

> Deprecated: use `<Image variant="icon" />`. This alias forwards every prop to Image and warns once in development. Its behaviour is documented by Image, which now owns the icon mode.

- Tier: A (Núcleo) · configKey: `components.defaults.ImageIcon`
- Spec source: transparent PNG/SVG tinted with CSS masking; WAI-ARIA `img` role; WCAG 1.4.11 non-text contrast
- Status: approved for implementation (2026-11-13)
- Contract: `packages/react/src/ImageIcon/component.json`

## 1. Purpose

Uses a transparent PNG or SVG file as an icon that takes the current text color and a token size, so any icon file can be tinted and resized like the built-in icons.

## 2. Props

- `src: string` (required) — URL of a PNG or SVG with a transparent background.
- `size?: 'sm' | 'md' | 'lg'` (md) — size token, using the same steps as Icon.
- `color?: string` (currentColor) — a token name (`--my-token`), `var(--my-token)` or any CSS color.
- `label?: string` — accessible name; without it the icon is decorative and `aria-hidden`.
- `className?: string` — extra class names on the root span.

## 3. Behaviour (testable rules)

1. Renders a `span.fkc-image-icon` with `role="img"` only when `label` is given; the image is applied with `mask-image` (and `-webkit-mask-image`) from `src` and a `background-color` of the chosen color, so the shape is tinted; `src` is set through an inline custom property `--fkc-image-icon-src` with `url()`.
2. `size` comes from the same size tokens as Icon (`sm`, `md`, `lg`) for both `inline-size` and `block-size`; the mask is `no-repeat`, centered and `contain`.
3. `color` feeds `--fkc-image-icon-color`; without it the icon follows `currentColor`, so it also follows the theme and forced colors (`forced-colors`: the icon uses `CanvasText`).
4. A `src` that is not an http(s), relative or `data:image` URL is ignored (no `javascript:` URLs) and a development `console.error` is logged.
5. An invalid `src` is reported once per source, not on every render.

## 4. A11y

- Decorative by default (`aria-hidden="true"`); a meaningful icon carries `label`, which becomes `role="img"` plus the accessible name.
- `currentColor` inherits contrast from the surrounding tokens; in forced colors the mask uses `CanvasText`.
- A colored icon is non-text content: its color must reach 3:1 against the adjacent background (WCAG 1.4.11).

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/TR/wai-aria-1.2/#img",
    "https://www.w3.org/TR/WCAG22/#non-text-contrast",
    "https://drafts.fxtf.org/css-masking-1/#the-mask-image"
  ],
  "assistedBy": null
}
```
