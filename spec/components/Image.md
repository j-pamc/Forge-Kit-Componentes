# Spec: Image

- Tier: A (Core) · configKey: `components.defaults.Image`
- Spec source: HTML `img` alt/loading/decoding; WAI-ARIA `role="img"`; WCAG 1.4.10
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/Image/component.json`

## 1. Purpose

One image component with three modes: a plain image (`variant="image"`), a small tinted icon (`variant="icon"`, formerly ImageIcon) and a brand logo that switches with the theme (`variant="logo"`, formerly Logo). All modes load lazily, keep their box stable and fall back when the image fails. `ImageIcon` and `Logo` are deprecated aliases that forward to this component.

## 2. Props

`src: string` (required) · `alt: string` (required; `''` only when decorative) · `variant?: 'image' | 'icon' | 'logo'` (`image`) · `fallback?: ReactNode` (default: neutral box with the alt text, or initials in icon mode) · `ratio?: string` (CSS aspect ratio such as `16 / 9`) · `fit?: 'cover' | 'contain'` (`cover`) · `radius?: 'none' | 'sm' | 'md' | 'lg'` (`none`) · `zoomable?: boolean` (false, image mode) · `width?: number` · `height?: number` or a size token (`sm`–`xl`) in logo mode · `texts?: { close?: string; zoom?: string }` · `size?: 'sm' | 'md' | 'lg'` (icon mode) · `color?: string` (icon tint) · `label?: string` (icon accessible name) · `srcDark?: string` (logo dark source) · `href?: string` (logo link).

## 3. Behaviour (testable rules)

1. Renders an `img` with `loading="lazy"`, `decoding="async"`, the given `alt` and the `width`/`height` attributes; the wrapper carries the CSS `aspect-ratio`, so nothing shifts.
2. On `error` the `img` is replaced by the fallback, and `role="img"` with the alt text is kept for assistive technology.
3. The image never exceeds its container: `max-inline-size: 100%`, and `object-fit` comes from `fit`.
4. With `zoomable` the image is wrapped in a button (accessible name from `texts.zoom` plus the alt) that opens the existing Dialog with `size="lg"` and the same image; Escape closes it and focus returns to the button.
5. A `src` that is not http(s), relative or a `data:image` URL is not rendered, and a development console error is logged.
6. Turning `zoomable` off, or a load failure, closes the enlarged view, and turning it on again does not reopen it by itself.
7. `variant="icon"` renders the mask-tinted `span.fkc-image-icon`: `size` uses the Icon size steps, `color` tints the shape (currentColor by default, CanvasText in forced colors), and a name from `label` or `alt` gives it `role="img"`; a failed load shows initials (or the custom fallback).
8. `variant="logo"` renders `span.fkc-logo` with a lazy light image and, when `srcDark` is set, a dark one; CSS shows only the matching theme, `height` uses the size tokens and `href` wraps both images in a named link. A failed load shows the shared fallback.
9. Ratio, fit, radius and the fallback work in every mode; the root carries `data-fkc-variant`, `data-fkc-fit`, `data-fkc-radius`, `data-fkc-ratio` and `data-fkc-failed`.

## 4. A11y

The `img` keeps the consumer-provided `alt` (`''` only when decorative). The failed state keeps a `role="img"` wrapper named by the alt, so the meaning is never lost. The zoom control is a real button with an explicit name and `aria-haspopup="dialog"`; the dialog is the existing focus-managed Dialog, so Escape closes it and focus returns to the trigger. Colour is never the only signal.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://html.spec.whatwg.org/multipage/images.html#alt",
    "https://www.w3.org/WAI/ARIA/apg/"
  ],
  "assistedBy": null
}
```
