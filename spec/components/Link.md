# Spec: Link

- Tier: A (Núcleo)
- Spec source: HTML `a`; WCAG 2.4.4
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Link.tsx`

## 1. Purpose

A styled anchor with safe external behavior and a router-friendly `asChild` mode.

## 2. Props

`href: string` (required) · `external?: boolean` (false) · `asChild?: boolean` (false) · `className?` · `children?`.

## 3. Behaviour (testable rules)

1. `external` adds `target="_blank"`, `rel="noopener noreferrer"` and `data-fkc-external`.
2. `asChild` clones its single child element and merges `href`, `fkc-link` and the child class; the external attributes apply too.
3. `asChild` without exactly one element child renders nothing and logs an error outside production.
4. `asChild` merges the wrapper `className` with the child's; a child that is not a single element degrades to a plain anchor instead of rendering nothing; long URLs wrap.
5. `href` accepts `http(s)`, `mailto`, `tel`, `sms` and relative URLs. Any other scheme (`javascript:`, `data:`) loses its `href` and logs an error outside production. Every component that renders links from data (Nav, Navbar, Sidebar, Breadcrumb, ListGroup, Kanban, Gantt, Scheduler, NotificationCenter) applies the same rule.

## 4. A11y

- Native link semantics and keyboard behavior; the link text must describe the destination.
- Links that open a new tab are marked with `data-fkc-external` so CSS can show an indicator; mention it in the text for screen readers.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-12",
  "declaration": "No third-party source code consulted or copied; written from the implementation in this repository",
  "referencesConsulted": []
}
```
