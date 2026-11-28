# Spec: NotificationCenter

- Tier: B (Composição) · configKey: `components.defaults.NotificationCenter`
- Spec source: WAI-ARIA region and live region semantics; WCAG 1.4.1 and 2.4.7
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/NotificationCenter/component.json`

## 1. Purpose

A persistent list of notifications with read and unread state, a count badge and a mark-all-as-read action.

## 2. Structure DOM

```html
<section class="fkc-notification-center" data-fkc-size="md" aria-label="Notifications">
  <div class="fkc-notification-center__header">
    <span class="fkc-notification-center__count">1 unread</span>
    <button type="button" class="fkc-notification-center__action">Mark all as read</button>
  </div>
  <span class="fkc-notification-center__live" aria-live="polite"></span>
  <ul class="fkc-notification-center__list">
    <li class="fkc-notification-center__item" data-fkc-unread>
      <a class="fkc-notification-center__content" href="/tasks/1">
        <span class="fkc-notification-center__title">Build finished</span>
        <span class="fkc-notification-center__time">Just now</span>
        <span class="fkc-notification-center__new">New</span>
      </a>
      <button type="button" class="fkc-notification-center__dismiss" aria-label="Dismiss Build finished">×</button>
    </li>
  </ul>
</section>
```

Parts: `root`, `header`, `count`, `action`, `live`, `list`, `item`, `content`, `title`, `description`, `time`, `new`, `dismiss`, `empty`. Attributes: `data-fkc-size`, `data-fkc-unread`.

## 3. Props

`items` (required) · `onRead?: (id) => void` · `onReadAll?: () => void` · `onDismiss?: (id) => void` · `label?: string` (accessible name; defaults to `notificationCenter.label`) · `emptyText?: string` · `maxHeight?: string` (CSS length; the list scrolls inside) · `size?: 'sm' | 'md'` (md).

## 4. Behaviour (testable rules)

1. The root is a named region with a header showing the unread count and a Mark all as read button, and a `ul` list. Unread items carry `data-fkc-unread` and a visible `New` text, so state is never colour alone.
2. Activating an item calls `onRead(id)`. Items with `href` render a link, otherwise a button. When `onDismiss` is provided every item has a dismiss button named from the registry.
3. Only items added after the first render are announced through an `aria-live="polite"` region; the initial list is not announced.
4. With no items the empty text is shown. When `maxHeight` is set, the list scrolls and becomes keyboard focusable (`tabIndex=0`).
5. Dismissing hands focus to a neighbouring notification; a re-render without new items keeps the current announcement; a modified or non-primary click on a link is not reported as read; unread rows keep a marker in forced-colors mode.

## 5. A11y

The region has an accessible name. Read and unread state is conveyed by text, not colour. Item controls are native links or buttons, and the dismiss control has a title-specific accessible name. The live region exists from the first render and only announces additions, not re-renders. The scrolling list is a tab stop with a visible focus ring.

## 6. Required tests

Region name, unread count, mark-all action; `data-fkc-unread` and visible New text; link and button activation calling `onRead`; dismiss names and `onDismiss`; polite live region silent on mount and announcing additions only; empty text and override; focusable list only with `maxHeight`; size attribute; disabled mark-all when nothing is unread.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/",
    "https://www.w3.org/TR/wai-aria-1.2/#aria-live"
  ],
  "assistedBy": null
}
```
