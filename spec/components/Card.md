# Spec: Card

- Tier: A (Core) — configKey: `components.defaults.Card`
- Spec source: WAI-ARIA (no role on a generic container); WCAG 2.2 1.4.11 non-text contrast
- Status: approved for implementation (2026-11-13)
- Machine contract: `packages/react/src/Card/component.json`

## 1. Purpose

A bordered surface that groups a header, a body and a footer of related content.

## 2. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| variant | outlined \| elevated \| filled | outlined | outlined uses the border token, elevated the shadow token, filled the sunken surface token |
| padding | none \| sm \| md \| lg | md | Padding token for the inset and the gap between parts |
| as | ElementType | div | Use `article` or `section` when it is a landmark-free unit of content |
| header | node | – | Rendered as `fkc-card__header` only when given |
| footer | node | – | Rendered as `fkc-card__footer` only when given |
| children | node | – | The body, rendered as `fkc-card__body` only when given |
| color | string | – | Text colour as a token name (`--my-token`), `var(--my-token)` or any CSS colour; the footer follows it |
| background | string | – | Surface colour as a token name (`--my-token`), `var(--my-token)` or any CSS colour |
| className | string | – | Extra class on the root |

## 3. Behaviour

1. Root has class `fkc-card`, `data-fkc-variant` and `data-fkc-padding`; header, body and footer are the parts `fkc-card__header`, `fkc-card__body` and `fkc-card__footer`, rendered only when given and not an empty or whitespace-only string.
2. The card never sets a fixed width: it fills its container (`inline-size: 100%`), its content can shrink (`min-inline-size: 0`) and long unbroken strings wrap (`overflow-wrap: anywhere`); the header, body and footer can also shrink (`min-inline-size: 0`).
3. Elevated uses the shadow token; outlined uses the border token; filled uses the sunken surface token.
4. No role is added; the consumer chooses the element with `as`. When `onClick` is given the root becomes a keyboard button: it gets `role="button"` and `tabIndex=0` unless the consumer sets them, Enter and Space trigger the click, and `:focus-visible` draws the focus ring.
5. The footer uses the muted text token by default; `color` sets the card text token and the footer follows it, so a custom colour covers the whole card.
6. In forced-colors mode elevated and filled cards keep a system border, so the surface edge stays visible when the shadow is dropped; the focus ring becomes an outline.
7. `padding="none"` removes the inset with the zero space token but keeps the default gap between parts, so the parts do not touch.

## 4. A11y

- The root is a generic container with no implied role; landmarks come from the element the consumer chooses with `as` (`article`, `section`) or from an explicit `role`. A card made clickable with `onClick` becomes a button unless the consumer chooses another role.
- Heading levels inside the header remain the consumer's responsibility; the Card does not invent a heading.
- Border, shadow and filled surfaces are visual only: no information depends on the variant (WCAG 1.4.1), and the border keeps non-text contrast (WCAG 1.4.11).
- A clickable card is reachable and operable from the keyboard (WCAG 2.1.1), and its focus ring stays visible in normal and forced-colors modes (WCAG 2.4.7).

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/TR/wai-aria-1.2/#generic",
    "https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html"
  ],
  "assistedBy": null
}
```
