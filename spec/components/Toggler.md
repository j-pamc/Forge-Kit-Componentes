# Spec: Toggler

- Tier: A (Core) · configKey: `components.defaults.Toggler`
- Spec source: WAI-ARIA `aria-pressed` toggle button; WCAG 1.4.1 use of color
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/Toggler/component.json`

## 1. Purpose

A button that toggles between two states, like bold or mute (a toggle button).

## 2. Structure DOM

```html
<button class="fkc-toggler" type="button" aria-pressed="true" data-fkc-pressed="true"
  data-fkc-variant="outline" data-fkc-size="md">
  <span class="fkc-toggler__label">Bold</span>
</button>
```

Parts: `root`, `label`. Attributes: `data-fkc-pressed`, `data-fkc-variant`, `data-fkc-size`.

## 3. Props

`pressed?: boolean` · `defaultPressed?: boolean` · `onPressedChange?: (pressed: boolean) => void` ·
`children?: ReactNode` (label or icon) · `label?: string` (accessible name when children are only an icon) ·
`variant?: 'outline' | 'ghost' | 'filled'` (outline) · `size?: 'sm' | 'md' | 'lg'` (md) · `disabled?: boolean`.

## 4. Behaviour (testable rules)

1. Renders `<button type="button">` with `aria-pressed` reflecting the state; Enter and Space toggle;
   `data-fkc-pressed`, `data-fkc-variant` and `data-fkc-size` are set.
2. The pressed state is never shown by colour alone: an inset shape (and `aria-pressed`) marks it.
3. Controlled and uncontrolled both work; `disabled` disables the button; the hit target respects
   `--fkc-hit-min`.
4. A held key toggles once (auto-repeat is ignored) and a passed `aria-label` names the button; the pressed state keeps an outline in forced-colors mode.

## 5. A11y

- `aria-pressed` exposes the state to assistive technology; the inset shape and background are visual
  reinforcement only.
- `label` supplies the accessible name when the children are purely an icon.
- Keyboard activation uses the native button behaviour (Enter and Space).
- Disabled uses the native `disabled` attribute.

## 6. Required tests

Button/type and attributes; aria-pressed and data attributes; Enter and Space; label as accessible name;
pressed is not colour alone; controlled and uncontrolled; disabled; hit target token.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/button/",
    "https://www.w3.org/TR/wai-aria-1.2/#aria-pressed"
  ],
  "assistedBy": null
}
```
