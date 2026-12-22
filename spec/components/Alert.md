# Spec: Alert

- Tier: A (Núcleo) · configKey: `components.defaults.Alert`
- Spec source: APG Alert pattern (role mapping)
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/Alert/component.json`

## 1. Purpose

Inline message next to the content it describes (form summaries, notices) — static, never a popup.
`variant="banner"` is the full-width announcement mode that absorbs the former `AnnouncementBar`
component (T1012): dismissible with a persistence key, an optional action and a text-based icon
per tone.

## 2. Structure DOM

```html
<div class="fkc-alert" role="alert|status" data-fkc-tone="danger">
  <span class="fkc-alert__icon" aria-hidden="true">…</span>
  <div class="fkc-alert__content">
    <p class="fkc-alert__title">Could not save</p>
    <p class="fkc-alert__description">Check the highlighted fields.</p>   <!-- optional -->
  </div>
  <div class="fkc-alert__action">…consumer button…</div>                  <!-- optional -->
  <button class="fkc-alert__dismiss" aria-label="Dismiss">×</button>       <!-- optional -->
</div>
```

Parts: `root`, `icon`, `content`, `title`, `description`, `action`, `dismiss`.
Tone names: `info`, `success`, `warning` and `danger`. Attributes: `data-fkc-tone` (info | success | warning | danger) and `data-fkc-banner` (banner mode). The root also accepts the standard `div` attributes (`id`, `aria-*`, `data-*`); the component owns `role` and `data-fkc-variant`.

## 3. Props

`variant?` ('inline' | 'banner', default inline) · `tone?` ('info' | 'success' | 'warning' | 'danger', default info) · `persist?` (banner storage key) · `title` · `description?` · `dismissible?` (false) · `onDismiss?` · `action?` (ReactNode) · `label?` (banner region name) · `texts?` ({ dismiss? }) · `className?`.

## 4. Behaviour (testable rules)

1. **Role mapping:** `danger` → `role="alert"` (assertive); `info`/`success`/`warning` → `role="status"` (polite) — the announcement matches the severity (T6.10 ready-when).
2. **Icon per tone** (own icon set, `aria-hidden`): info → `info`, success → `check`, warning → `alert`, danger → `x`.
3. **Dismissible** renders the close button named `alert.dismiss`; without `onDismiss` no button appears (a dismiss button that does nothing is worse than none).
4. **`action`** renders in `.fkc-alert__action` as consumer content (no copy of ours).
5. **No loose strings:** the only copy is `alert.dismiss`.
6. **Root attributes:** the root forwards the standard `div` attributes (`id`, `aria-*`, `data-*`), so a form field can point at the summary; the component keeps `role` and `data-fkc-variant`.
7. **Severity change:** changing `tone` on a mounted alert replaces the live region node, so the new role and its message are announced again.
8. **Focus after dismissal:** activating the dismiss button returns focus to the element that was focused when the alert appeared, when it is still in the document.

## 5. A11y

- Announced once via role; icon is decorative (the text carries the meaning — never colour alone).
- The dismiss button is a real button with an accessible name; `description` sits in the same reading order as the title.

## 6. Required tests

Default info + status role; danger → alert role + tone attrs; all four tones map to their icon; dismissible button with `alert.dismiss` and `onDismiss`, absent otherwise; action slot; title/description parts; root forwards `id`, `aria-describedby` and `data-testid`; a severity change replaces the live region; dismissal returns focus to where it was before the alert appeared.

## 7. Merged mode: banner (from AnnouncementBar)

`variant="banner"` renders a named `role="region"` spanning the full width. `tone` selects the
AnnouncementBar icon (`info` → `i`, `success` → check icon, `warning` → `!`, `danger` → `!!`) and is
exposed as `data-fkc-tone` while `data-fkc-banner` marks the mode. With
`dismissible` the button hides the banner on its own; `persist` stores the dismissal under
`fkc-announcement:<persist>` and is read in a layout effect before first paint. Dismissal moves
focus to the next (or previous) focusable control. `label` wins over a native `aria-label`, which
wins over `announcementBar.label`; the dismiss name comes from `texts.dismiss` →
`announcementBar.dismiss` → `Dismiss`.

```html
<div class="fkc-alert fkc-announcement-bar" data-fkc-banner data-fkc-tone="danger"
     data-fkc-tone="danger" role="region" aria-label="Announcement">
  <span class="fkc-alert__icon fkc-announcement-bar__icon" aria-hidden="true">!!</span>
  <div class="fkc-alert__content">
    <p class="fkc-alert__title fkc-announcement-bar__content">Billing failed.</p>
  </div>
  <div class="fkc-alert__action fkc-announcement-bar__action">…</div>
  <button type="button" class="fkc-alert__dismiss fkc-announcement-bar__dismiss"
          aria-label="Dismiss">×</button>
</div>
```

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the APG alert pattern description and the A19 contract",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/alert/"]
}
```
