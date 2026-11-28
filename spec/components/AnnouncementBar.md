# Spec: AnnouncementBar — @deprecated Use `Alert variant="banner"` (spec/components/Alert.md).

- Tier: A (Núcleo) · configKey: `components.defaults.AnnouncementBar`
- Spec source: WAI-ARIA `region` landmark; WCAG 1.4.1 (use of color)
- Status: deprecated — moved to `Alert variant="banner"` (2026-11-27)
- Contract: `packages/react/src/AnnouncementBar/component.json`

## 1. Purpose

A full-width message at the top of a page that the user can dismiss and that stays dismissed.

## 2. Structure DOM

```html
<div class="fkc-announcement-bar" role="region" aria-label="Announcement" data-fkc-variant="info">
  <span class="fkc-announcement-bar__icon" aria-hidden="true">i</span>
  <div class="fkc-announcement-bar__content">Version 2 is available.</div>
  <div class="fkc-announcement-bar__action">…</div>
  <button type="button" class="fkc-announcement-bar__dismiss" aria-label="Dismiss">×</button>
</div>
```

Parts: `root`, `icon`, `content`, `action`, `dismiss`. Attributes: `data-fkc-variant`, `role`, `aria-label`. The root forwards the standard `div` attributes (`id`, `style`, `data-*`, event handlers); the component owns `role` and `data-fkc-variant`, and `label` takes precedence over a native `aria-label`.

## 3. Props

`children: ReactNode` (required) · `variant?: 'info' | 'success' | 'warning' | 'danger'` (info) · `dismissible?: boolean` (false) · `storageKey?: string` · `action?: ReactNode` · `label?: string` (accessible name; defaults to `announcementBar.label`) · `onDismiss?: () => void` · `texts?: { dismiss? }`.

## 4. Behaviour (testable rules)

1. Renders a region (`role="region"` with `aria-label` from `label`, then a native `aria-label`, then the provider text, default `Announcement`); the variant is shown with a text-based icon name and `data-fkc-variant`, never by color alone.
2. When `dismissible`, a dismiss button with the accessible name from `texts` is shown; activating it hides the bar, calls `onDismiss` and, when `storageKey` is given, stores the dismissal under `fkc-announcement:<storageKey>`.
3. A stored dismissal keeps the bar hidden on the next mount only while the bar is `dismissible`; changing `storageKey` re-reads the stored value, so an unused key shows the bar again. The stored value is read in a layout effect so the server and client first render match and a returning visitor never sees the bar flash.
4. A failing `localStorage` never throws: the bar stays visible on read and the dismissal lasts for the current mount on write.
5. Activating the dismiss button moves focus to the next focusable control after the bar, or to the previous one when nothing follows it, so focus never falls to `body`.
6. The `danger` mark is not the dismiss glyph, so an error bar never shows a severity mark shaped like a control.

## 5. A11y

The region is named by `label` so screen-reader users can jump to it; the dismiss control is a native button with a translated accessible name, and the variant is carried by text (icon glyph plus data attribute), never by color alone.

## 6. Required tests

Region role and default name; `label` override and native `aria-label` fallback; each variant's `data-fkc-variant` and text-based icon; the danger mark differs from the dismiss glyph; action slot; no dismiss button by default; dismiss hides the bar and calls `onDismiss`; text precedence (prop → context → registry); storage key written on dismissal; stored dismissal hides the next mount only when dismissible; a changed `storageKey` shows the bar again; the stored value is read before paint; dismissal moves focus to a neighbouring control; a throwing `localStorage` never breaks the component.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
