# Spec: Button

- Tier: A (Core) · Primitives: PressAndFocus · configKey: `components.defaults.Button`
- Spec source: W3C ARIA APG — *Button pattern*; WHATWG HTML (`button`, `type`)
- Status: approved for implementation (2026-11-07) — the implementer works only from this document (clean-room, `legal/clean-room.md`, section 5)
- Machine contract: `packages/react/src/Button/component.json`

## 1. Purpose

Triggers an immediate action. Does not navigate (navigation is `asChild` with the router's Link).

## 2. DOM structure and classes

- Element: native `<button>`, `type="button"` by default (never implicit `submit`).
- Parts: `root` (`.fkc-button`), `icon`, `label`, `spinner`.
- State attributes: `data-fkc-variant`, `data-fkc-size`, `data-fkc-loading`, `data-fkc-disabled`.

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| variant | primary \| secondary \| outline \| ghost \| danger \| link | primary | + global variants via `components.variants` |
| size | sm \| md \| lg | md | md = `--fkc-control-h-md`, minimum `--fkc-hit-min` |
| loading | boolean | false | see section 4 |
| disabled | boolean | false | `disabled` + `data-fkc-disabled` |
| focusableWhenDisabled | boolean | false | true = `aria-disabled` instead of `disabled` (focus is kept) |
| icon / iconEnd | node | — | `icon` parts |
| iconOnly | boolean | false | **requires `aria-label`** — dev error if missing |
| fullWidth | boolean | false | `inline-size: 100%` via class |
| type | button \| submit \| reset | button | |
| shortcut | string | — | record only; the global shortcut belongs to the app (T3.11) |
| asChild | boolean | false | renders the single child with merged props |
| className, children, refs | — | — | conventions from file 04 |

## 4. Behavior

1. **loading:** `aria-busy="true"`, `spinner` part visible, clicks blocked, **focus stays on the button** (does not drop focus, does not use `disabled` — otherwise focus would be lost), width unchanged (spinner absolutely positioned inside the button).
2. **disabled:** `disabled` attribute + `data-fkc-disabled`; not focusable (native) unless `focusableWhenDisabled` (`aria-disabled` + click ignored, focus allowed).
3. **Keyboard:** Enter and Space trigger (native `button` behavior); visible focus with `--fkc-focus-ring`; Enter on `type=submit` submits the form (native).
4. **Events:** `onClick` does not fire when `loading` or `disabled`.
5. **Dev error:** `iconOnly` without `aria-label` → `console.error('[ForgeKC] <Button iconOnly> missing aria-label. Add aria-label.')` (development only).
6. **asChild:** merges classes and state attributes into the single child. The child's own `onClick` and `onKeyDown` still run; the Button handlers run after them unless the child called `preventDefault()`. A child that is not natively interactive gets `role="button"`, `tabIndex` and Enter/Space activation. When disabled the child leaves the tab order and an `<a>` loses its `href`, unless `focusableWhenDisabled` is set. The loading `role="status"` region is rendered in this mode too.
7. **Long labels:** the label is clipped with an ellipsis instead of escaping a narrow container (`max-inline-size: 100%` and `min-inline-size: 0` on the root; `overflow: hidden` and `text-overflow: ellipsis` on the label).
8. **High contrast and reduced motion:** with `forced-colors: active` the border stays visible (`ButtonText`), disabled buttons use `GrayText`, and the focus ring becomes a `Highlight` outline; with `prefers-reduced-motion: reduce` the spinner stops.

## 5. Customization (9 surfaces)

Tokens: `--fkc-button-bg`, `--fkc-button-bg-hover`, `--fkc-button-fg`, `--fkc-button-radius`, `--fkc-button-min-h`, `--fkc-button-padding-x`, `--fkc-button-font-size`, `--fkc-button-transition`, `--fkc-button-spinner-size`. Variants: CSS via `[data-fkc-variant]`; `components.variants` adds new ones without a fork. Texts: `button.loading` (prop `texts` overrides). Unstyled/remove classes; eject `forgekc eject Button`.

## 6. A11y (checklist)

- [ ] Accessible name: label text, or `aria-label`/`aria-labelledby` on iconOnly
- [ ] `bg`/`fg` pair contrast validated by tokens (T2.8)
- [ ] Visible focus 3:1 against the surface; target ≥ 24px (44px on `pointer: coarse`)
- [ ] `aria-busy` while loading; state announced via the app's live region (optional)
- [ ] axe with no violations; NVDA/VoiceOver in one of the manual DoD tests

## 7. Required tests (DoD)

Render, variants/sizes (attributes), disabled, loading (aria-busy + no-fire + focus), iconOnly without label → dev error, asChild, class determinism — unit tests (Vitest + RTL); native keyboard and zero-reload E2E in the shared ones (T1.9).

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/button/",
    "https://html.spec.whatwg.org/multipage/form-elements.html#the-button-element"
  ],
  "assistedBy": null
}
```
