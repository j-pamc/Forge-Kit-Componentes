# Spec: ThemeSwitcher

- Tier: A (Núcleo) · configKey: `components.defaults.ThemeSwitcher`
- Spec source: WAI-ARIA radiogroup pattern; CSS `prefers-color-scheme`
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/ThemeSwitcher/component.json`

## 1. Purpose

Lets the user choose the color mode (light, dark or system) and persists the choice for the next visit. Three presentations share one state machine: a segmented icon pill, a single icon toggle and a header dropdown menu.

## 2. Props

`modes?: Array<'light' | 'dark' | 'system'>` (all three) · `value?` / `defaultValue?` (`'system'`) / `onChange?: (mode) => void` · `variant?: 'segmented' | 'toggle' | 'menu'` (`segmented`) · `showLabels?: boolean` (`false`) · `label?: string` (accessible name) · `applyToPage?: boolean` (`true`) · `size?: 'sm' | 'md' | 'lg'` (`md`) · `animation?: boolean` (`true`; set `false` for an instant switch). The menu variant also accepts the optional axes `contrast?: 'normal' | 'high'`, `density?: 'comfortable' | 'compact'` (with `defaultContrast`, `defaultDensity`, `onContrastChange` and `onDensityChange`); each given axis renders as an extra segmented group.

## 3. Behaviour (testable rules)

1. `segmented` is a `role="radiogroup"` of icon-only library Buttons with `role="radio"` and `aria-checked`; sun = light, moon = dark, monitor = system. Arrows (with RTL reversal), Home and End move focus and the selection like native radios. A decorative `.fkc-theme-switcher__indicator` slides behind the active segment and its `data-fkc-index` (also `data-fkc-active-index` on the root) follows the active value. `showLabels` renders the registry text beside each icon.
2. `toggle` is one library Button with two stacked icons: a click flips light ↔ dark (rotating the active icon in and fading the other out), while a long press (500 ms) or right-click opens a small library DropdownMenu with a System radio item.
3. `menu` is a library Button showing the current mode's icon; it opens the library DropdownMenu with Light, Dark and System as radio items. Contrast and density, when supplied, appear as additional segmented radiogroups inside the variant; selecting an option calls `onContrastChange` / `onDensityChange`.
4. Choosing a mode sets `data-mode` on the `html` element to `light` or `dark`; `system` resolves through `prefers-color-scheme` and follows changes. It also writes the `fkc-mode` cookie with `path=/` and `samesite=lax`. With `applyToPage={false}` it does neither and only calls `onChange`.
5. The applied `data-mode` is read in an effect, so the server and the first client output match.
6. Mode names, axis names and the next-mode label come from the message registry (`themeSwitcher.*`); a caller `aria-label` names the group in place of the default.
7. Only library Button/Icon/DropdownMenu primitives are used — no raw native buttons — and all styling uses design tokens. Motion uses `--fkc-ease-spring` and is disabled under `prefers-reduced-motion: reduce`.
8. The segmented indicator slides with the spring easing; the selected sun turns and scales, the moon rotates in, and hovering/pressing the segments gives feedback. The menu items show the same mode icons and a check mark on the active option.
9. The page theme change has no harsh flash. When `document.startViewTransition` exists, the new root snapshot is revealed by a circular `clip-path` animation centred on the activated control (coordinates are written on `<html>` as `--fkc-theme-reveal-x/y`). Otherwise a temporary `fkc-theme-transition` class on `<html>` cross-fades `background-color`, `color` and `border-color` for 200 ms and is then removed. Under `prefers-reduced-motion: reduce` or with `animation={false}` both paths are skipped and the switch is instant.

## 4. A11y

The segmented control and each optional axis expose named radiogroups with roving focus and arrow-key selection; the indicator is `aria-hidden`. Every icon-only segment, toggle and menu trigger has an accessible name from the registry, and tooltips may name segments as well. The toggle names the next mode in its accessible name. The choice never relies on color alone: the selected mode is announced through `aria-checked` or `menuitemradio`.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/radio/",
    "https://www.w3.org/TR/wai-aria-1.2/#radiogroup"
  ]
}
```
