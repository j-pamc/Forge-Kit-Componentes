# Spec: Accessibility utilities — VisuallyHidden, LiveRegion and SkipLink

- Tier: A (Núcleo) · configKey: `components.defaults.VisuallyHidden` / `LiveRegion` / `SkipLink`
- Spec source: WAI-ARIA `status`/`alert` live regions; WCAG 2.4.1 (Bypass Blocks), 1.3.1 and 4.1.3
- Status: approved for implementation (2026-11-11)
- Contracts: `packages/react/src/VisuallyHidden/component.json`, `LiveRegion/component.json`, `SkipLink/component.json`

## 1. Purpose

Three small utilities the rest of the system composes: hide text visually while keeping it for assistive technology, announce dynamic changes politely or assertively, and give keyboard users a first-tab bypass to the main landmark.

`Portal` is documented separately (A40) and `FocusScope` is the P3 primitive.

## 2. Structure DOM

```html
<span class="fkc-visually-hidden">Selected: 3</span>

<div class="fkc-live-region" role="status" aria-live="polite" aria-atomic="true">
  Saved
</div>

<a class="fkc-skip-link" href="#main">Skip to content</a>
```

Parts: `root` for each component. `LiveRegion` carries `data-fkc-visible` when shown.
Attributes: `aria-live`, `aria-atomic`, `aria-busy`, `data-fkc-visible`.

## 3. Props

| Component | Prop | Type | Default | Notes |
| --- | --- | --- | --- | --- |
| VisuallyHidden | as | ElementType | `'span'` | keeps the native element semantics |
| VisuallyHidden | className | string | — | merged with `fkc-visually-hidden` |
| LiveRegion | politeness | `'polite' \| 'assertive'` | `'polite'` | assertive renders `role="alert"` |
| LiveRegion | message | ReactNode | — | shorthand for `children` |
| LiveRegion | busy | boolean | false | sets `aria-busy` |
| LiveRegion | visible | boolean | false | shows the region (debug/status areas) |
| LiveRegion | children | ReactNode | — | used when `message` is absent |
| SkipLink | href | string | `'#main'` | target of the bypass link |
| SkipLink | label | string | context `appShell.skipToContent` | accessible text |
| SkipLink | className | string | — | merged with `fkc-skip-link` |

## 4. Behaviour (testable rules)

1. **VisuallyHidden:** renders exactly one element with the `fkc-visually-hidden` class; `as` changes the element without changing the class or children; any native HTML attribute is forwarded.
2. **LiveRegion politeness:** `polite` renders `role="status"` and `aria-live="polite"`; `assertive` renders `role="alert"` and `aria-live="assertive"`.
3. **LiveRegion content:** `aria-atomic="true"` so the whole message is announced; `message` wins over `children`; `busy` adds `aria-busy="true"` (omitted otherwise).
4. **LiveRegion visibility:** hidden with the same technique as VisuallyHidden by default; `visible` adds `data-fkc-visible` and the CSS stops clipping it.
5. **SkipLink:** renders one anchor with `fkc-skip-link`, the given `href` and a name from `label` > provider `appShell.skipToContent` > `'Skip to content'`.
6. **No state or effects:** all three are pure render functions; they never manage focus or timers themselves (`SkipLink` relies on the native anchor and a focusable target).
7. **A11y contract:** none of the utilities introduces a second landmark or a hidden interactive control.

## 5. A11y

- Skip links are the first tab stop (AppShell already orders them first) and become visible on focus; the target must accept focus (`tabindex="-1"`).
- Live regions announce without stealing focus; assertive is reserved for errors that need immediate attention.
- Visually hidden text stays in the accessibility tree and never uses `display: none`.
- Reduced motion removes the skip-link transition.

## 6. Required tests

VisuallyHidden element/class/attributes; LiveRegion polite vs assertive roles and aria; message vs children; busy; visible flag; SkipLink default/custom/provider label and href; provider text override.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-11",
  "declaration": "No third-party source code consulted or copied; implemented from the WAI-ARIA live region and bypass-block descriptions",
  "referencesConsulted": [
    "https://www.w3.org/TR/wai-aria-1.2/#status",
    "https://www.w3.org/TR/wai-aria-1.2/#alert",
    "https://www.w3.org/WAI/WCAG21/Understanding/bypass-blocks.html"
  ],
  "assistedBy": null
}
```
