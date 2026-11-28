# Spec: CloseButton

- Tier: A (Núcleo) · configKey: `components.defaults.CloseButton`
- Spec source: WAI-ARIA button pattern; WCAG 2.5.8 target size
- Status: approved for implementation (2026-11-14), shared internal control (CB1)
- Contract: `packages/react/src/CloseButton/component.json`

## 1. Purpose

A standard icon button that closes or dismisses something. It is a building block:
Dialog, Drawer, Toast, Alert, Tabs and Chip render it internally instead of drawing
their own "x". It stays exported for consumers that need the same close control, but
it is not a standalone documentation page; its old URL redirects to the Button page.
For a close action prefer `Button` with an icon, or the built-in close of the component
that owns the surface.

## 2. Structure DOM

```html
<button type="button" class="fkc-close-button" data-fkc-size="md" aria-label="Close">
  <svg class="fkc-icon fkc-close-button__icon" data-fkc-size="md" aria-hidden="true">…</svg>
</button>
```

Parts: `root`, `icon`. Attributes: `data-fkc-size`.

## 3. Props

`onClick?: (event: MouseEvent<HTMLButtonElement>) => void` · `label?: string` (accessible name; defaults to the `closeButton.close` text, "Close", with `dialog.close` as the shared fallback) · `aria-label` (used when `label` is absent) · `size?: 'sm' | 'md'` (md) · `disabled?: boolean` · `unstyled?: boolean` · `className?: string` · `tooltip?: TooltipProp`.

## 4. Shared use

1. `sm` is used by compact controls (Chip remove, Tabs close); `md` by Dialog, Drawer,
   Toast and Alert. Each host keeps its own accessible name, part class, test id and
   close/remove behaviour.
2. The host may keep a context class (for example `fkc-alert__dismiss`) to carry the
   surrounding foreground colour; the shared control owns the geometry, ghost look and
   focus ring.

## 5. Behaviour (testable rules)

1. Renders a real `button` with `type="button"`, the built-in `x` icon marked `aria-hidden`, and an accessible name taken from the first non-empty of `label`, an `aria-label` prop, the `closeButton.close` registry text, the `dialog.close` registry text and the built-in default, so an empty string never leaves the button unnamed.
2. The hit target is at least `--fkc-hit-min` in every size, the root never exceeds the inline size of its container, and the focus ring uses `--fkc-focus-ring`.
3. `disabled` disables the button and dims it only through `--fkc-color-text-disabled`.
4. In forced-colors mode the focus ring is drawn with the system `Highlight` colour and a disabled button uses the system `GrayText` colour.
5. `unstyled` drops the `fkc-close-button` classes while keeping the accessible name, ARIA and `data-fkc-size`.

## 6. Tokens

- `--fkc-close-button-size` (the visual control size)
- `--fkc-close-button-color` (the glyph colour)
- `--fkc-close-button-bg-hover`
- `--fkc-close-button-bg-active`
- `--fkc-close-button-radius`

## 7. A11y

A native button keeps Enter and Space activation and the disabled state, while the accessible name tells screen-reader users what the icon closes. The icon is decorative and never exposed on its own. The control keeps the minimum target size at every visual size and shows the shared focus ring.

## 8. Required tests

Button element with `type="button"` and default accessible name; empty `label` and empty provider texts falling back to the next non-empty source; decorative icon; `label` and `aria-label` overrides; provider text precedence; each size reflected in `data-fkc-size`; hit target, container cap, focus ring and forced-colors tokens in the CSS; disabled state uses only the disabled colour token and blocks clicks; `unstyled`; and each of Dialog, Drawer, Toast, Alert, Tabs and Chip renders `.fkc-close-button` and still closes or removes with click and keyboard.

## 9. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/button/",
    "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html"
  ],
  "assistedBy": null
}
```
