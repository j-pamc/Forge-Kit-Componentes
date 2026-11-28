# Spec: AutoBreadcrumb

- Tier: A (Núcleo) · configKey: `components.defaults.AutoBreadcrumb`
- Status: **deprecated** — use `Breadcrumb` with `pathname`, `routes` and `homeLabel` (2026-11-26)
- Spec source: W3C ARIA APG Breadcrumb — no third-party code
- Contract: `packages/react/src/AutoBreadcrumb/component.json`
- Composes: Breadcrumb (pathname building, rendering, collapse, aria-current, separator)

## 1. Purpose

Backwards-compatible wrapper. It accepts the old props and renders `<Breadcrumb pathname=… routes=… homeLabel=… />`; the pathname logic, current-page handling, collapse and rendering now live in Breadcrumb. New code should import Breadcrumb directly.

## 2. Structure DOM

The result is identical to Breadcrumb pathname mode: one `<nav aria-label>`, an ordered list, links for ancestors and a non-link current page.

```html
<nav class="fkc-breadcrumb" aria-label="Breadcrumb">
  <ol class="fkc-breadcrumb__list">
    <li class="fkc-breadcrumb__item"><a class="fkc-breadcrumb__link" href="/">Home</a></li>
    <li class="fkc-breadcrumb__item"><a class="fkc-breadcrumb__link" href="/docs">Docs</a></li>
    <li class="fkc-breadcrumb__item"><span class="fkc-breadcrumb__text" aria-current="page">Components</span></li>
  </ol>
</nav>
```

Parts: inherited from Breadcrumb; AutoBreadcrumb adds no DOM of its own.

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| pathname | string | — | current path, query/hash ignored |
| routes | `BreadcrumbRoute[]` | `[]` | `{ path, label, href? }`; `href` defaults to `path` |
| root | `{ label, href? }` | `{ label: breadcrumb.home, href: '/' }` | first crumb, forwarded as an explicit `homeLabel` and a `/` route |
| linkComponent | ElementType | `'a'` | host router link forwarded to Breadcrumb |
| maxItems | number | Breadcrumb default (4) | forwarded collapse threshold |
| label | string | context `breadcrumb.label` | nav name |
| className | string | — | forwarded |

`BreadcrumbRoute.label` is a string so unknown paths can fall back safely.

## 4. Behaviour (testable rules)

1. **Deprecated wrapper:** every render forwards to `Breadcrumb` and adds no logic of its own.
2. **Normalise:** strip query/hash, collapse repeated slashes and trim the trailing slash; `/` yields only the root crumb.
3. **Segments:** every path segment becomes a crumb with the cumulative path (`/docs`, `/docs/components`).
4. **Routes:** an exact route overrides the humanised label and, when given, the href; a route for `/` overrides the root label unless `root` is supplied.
5. **Unknown labels:** decode the segment, replace `-`/`_` with spaces and capitalise the first letter of each word, including letters outside ASCII; invalid percent-encoding is repaired instead of shown verbatim, so no raw slug or percent escape is ever rendered.
6. **Current page:** the last crumb is marked `aria-current="page"` by Breadcrumb and is **not a link** (T1297); all ancestors are links through `linkComponent`.
7. **Collapse:** `maxItems` is forwarded unchanged, so the first + ellipsis + last-two behaviour applies (default 4).
8. **No state:** the wrapper is pure; changing `pathname` updates the trail on the next render without effects.

## 5. A11y

- One named `<nav>` and an ordered list; the last item is the current page as text, not a dead link.
- Labels are readable text, not slugs; separators are decorative.
- Collapse exposes Breadcrumb's expand button with `aria-expanded`.
- Router links keep their native semantics; the consumer supplies `linkComponent`.

## 6. Required tests

Root path; nested segments and cumulative hrefs; explicit route labels/hrefs; unknown slug humanisation; query/hash stripped; maxItems forwarded; linkComponent used; root route override; current page is a non-link with `aria-current="page"`.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-10",
  "declaration": "No third-party source code consulted or copied; implemented from the APG breadcrumb pattern and the project's own breadcrumb component.",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/"],
  "assistedBy": null
}
```
