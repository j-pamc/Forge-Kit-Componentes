# Spec: Sidebar

- Tier: A (Núcleo) · configKey: `components.defaults.Sidebar`
- Spec source: W3C ARIA APG landmarks and keyboard practices — no third-party code
- Status: approved for implementation (2026-11-10); docs-navigation extension 2026-11-27
- Contract: `packages/react/src/Sidebar/component.json`
- Composes: AppShell (the aside landmark), Drawer (mobile), Tooltip via native title fallback

## 1. Purpose

Grouped navigation for a shell sidebar that is also configurable enough to **be** the docs site's
side navigation: nested item trees with counts, section headings and separators, a filter, an
active item revealed inside its own scroll box, an explicit drawer breakpoint, keyboard navigation
and a composition API. The component is a `<nav>` so the AppShell owns the complementary `<aside>`
landmark.

## 2. Structure DOM

```html
<div class="fkc-sidebar" data-fkc-sticky data-fkc-variant="push">
  <div class="fkc-sidebar__header">
    <span class="fkc-sidebar__title">Documentation</span>
    <button class="fkc-sidebar__toggle" aria-expanded="true" aria-controls="…">Toggle sidebar</button>
  </div>
  <div class="fkc-sidebar__filter-wrap">
    <span class="fkc-sidebar__filter-icon" aria-hidden="true">…</span>
    <input type="search" class="fkc-sidebar__filter" aria-label="Filter" placeholder="Filter" />
  </div>
  <nav class="fkc-sidebar__nav" aria-label="Sidebar navigation" id="…">
    <div class="fkc-sidebar__group">
      <details class="fkc-sidebar__group-disclosure" data-fkc-sidebar-key="g:main" open>
        <summary class="fkc-sidebar__group-summary" aria-expanded="true">
          <span class="fkc-sidebar__group-label" id="…">Main</span>
          <span class="fkc-sidebar__count" aria-label="12 items">12</span>
          <span class="fkc-sidebar__chevron" aria-hidden="true">…</span>
        </summary>
        <ul class="fkc-sidebar__list" aria-labelledby="…">
          <li><details class="fkc-sidebar__disclosure" open>…</details></li>
          <li><a class="fkc-sidebar__link" aria-current="page" href="/">Home</a></li>
        </ul>
      </details>
    </div>
    <p class="fkc-sidebar__section-label">Reference</p>
    <hr class="fkc-sidebar__separator" />
    <p class="fkc-sidebar__empty" role="status">No results</p>
  </nav>
  <div class="fkc-sidebar__footer">…</div>
  <button class="fkc-sidebar__mobile-toggle" aria-expanded="false">Navigation menu</button>
  <dialog class="fkc-drawer">…mobile copy…</dialog>
</div>
```

Parts: `root`, `header`, `title`, `toggle`, `nav`, `group`, `group-label`, `group-summary`, `list`,
`link`, `icon`, `label`, `badge`, `count`, `section`, `section-label`, `separator`, `filter`,
`filter-wrap`, `filter-icon`, `empty`, `footer`, `mobile-toggle`.
Attributes: `data-fkc-collapsed`, `data-fkc-variant`, `data-fkc-sticky`, `data-fkc-drawer`,
`data-fkc-sidebar-key`.

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| title | ReactNode | — | header label |
| groups | `SidebarEntry[]` | — | groups, `{ type: 'section', label }` headings and `{ type: 'separator' }` rules |
| items | `SidebarItem[]` | — | convenience ungrouped list, appended last |
| children | ReactNode | — | composition API: `Sidebar.Group`, `Sidebar.Item`, `Sidebar.Section`, `Sidebar.Separator` |
| footer | ReactNode | — | pinned after the nav |
| collapsed / defaultCollapsed / onCollapsedChange | boolean / boolean / `(collapsed) => void` | false | controlled/uncontrolled icon mode |
| toggleLabel | string | context `sidebar.toggle` | collapse button |
| navLabel | string | context `sidebar.label` | `<nav>` name |
| linkComponent | ElementType | `'a'` | host router link |
| shortcut | boolean | true | Mod+\ toggles collapse |
| variant | `'push' \| 'overlay'` | `'push'` | overlay floats over content on wide screens |
| persist | string | — | Storage key: collapsed state and open branches in localStorage; open branches and scroll position in sessionStorage |
| filter | `boolean \| string` | false | render the search box; a string seeds the query |
| onFilterChange | `(value: string) => void` | — | search text callback (value, never the event) |
| filterLabel / filterPlaceholder / noResultsLabel | string | context texts | search accessible name, placeholder, empty message |
| activeHref | string | — | href of the current page |
| isActive | `(item: SidebarItem) => boolean` | — | custom active check, combined with `activeHref` |
| showCount | boolean | false | show a count next to group titles |
| collapsibleGroups | boolean | true | set false for plain, non-disclosure group labels |
| defaultGroupOpen | boolean | true | initial group state; active ancestors always open |
| drawerBelow | number \| string | — | px width (or CSS length / media query) that turns the tree into a drawer |
| sticky | boolean | true | stick inside the container and scroll the tree itself |
| className | string | — | root |

Item: `{ id, label, href?, onSelect?, current?, active?, icon?, badge?, items?, children?, disabled?, defaultOpen? }`.
`items` is the preferred alias of the original one-level `children`.
Group: `{ id, label?, items, count?, collapsible?, defaultOpen?, showCount? }`.
Section: `{ type: 'section', id?, label }`; separator: `{ type: 'separator', id? }`.

## 4. Behaviour (testable rules)

1. **Navigation:** one named `<nav>` with entries in order; item `href` uses `linkComponent`, `onSelect` renders a button; `current`, `active`, `activeHref` and `isActive` get `aria-current="page"`.
2. **Groups and nesting:** a labelled group is a `<details>` disclosure with a chevron and `aria-expanded`; items with `items`/`children` are nested disclosures. A count shows beside the title when `showCount` is true (explicit `group.count` wins; otherwise leaf items are counted). `defaultGroupOpen` and per-branch `defaultOpen` choose the initial state.
3. **Sections:** `{ type: 'section' }` renders a section label between groups; `{ type: 'separator' }` renders an `<hr>`; both work in data and in the composition API.
4. **Filter:** with `filter`, a labelled search box appears above the nav. It filters recursively without flattening groups, highlights every matching substring with `<mark>`, force-opens branches while querying and renders `role="status"` "No results" when nothing matches. Escape clears the query.
5. **Active:** the active item gets `aria-current="page"`; its group and nested ancestors auto-expand; it is scrolled into view inside the sidebar on mount and whenever the active target changes. Filtering does not fight the reveal.
6. **Collapse:** icon mode is available only when every item has an icon. The toggle flips `collapsed`, sets `data-fkc-collapsed` and `aria-expanded`, and every link keeps its accessible name. `collapsed` wins over `defaultCollapsed`; `onCollapsedChange` reports each request.
7. **Sticky/drawer:** by default the root is `position: sticky` with its own vertical scroll. Below 48rem (or below `drawerBelow`, or in the overlay variant on small screens) the inline nav is hidden behind the Navigation menu toggle, which opens the same tree in a Drawer; selecting an item closes it. `data-fkc-sticky` / `data-fkc-drawer` expose the state.
8. **Keyboard:** ArrowDown/ArrowUp move through visible links, buttons and disclosures; Home/End jump to the first/last; ArrowRight expands a collapsed branch or enters its first child; ArrowLeft collapses a branch or focuses its parent summary; printable characters type-ahead to the next matching label. Disabled items are skipped.
9. **Persistence:** `persist` stores the collapsed rail as `fkc-sidebar:<key>` (a plain `"true"`/`"false"` string) and open branches as `fkc-sidebar:<key>:open`, and open branches plus scroll position as JSON in sessionStorage under `fkc-sidebar:<key>:session`. The scroll position is restored once the restored branches have rendered. Changing `activeHref`, `isActive` or `items` keeps the same node, open groups and scroll; the active item is scrolled into the sidebar only when it is outside its visible part. An active item's ancestors are re-opened even if a saved state had them closed.
10. **Shortcut:** Mod+\ toggles collapse from anywhere while `shortcut` is true; it never fires in a text field.
11. Composition: `<Sidebar.Group>`, `<Sidebar.Item>`, `<Sidebar.Section>` and `<Sidebar.Separator>` produce the same entries as `groups`; data and composition can be mixed. The collapse chevron is directional and mirrors in right-to-left.

## 5. A11y

- A single named `<nav>` per rendered tree; the AppShell provides the complementary landmark.
- Disclosures expose `aria-expanded`; group lists keep their accessible name via `aria-labelledby`.
- Filter matches are marked with `<mark>` but the full label remains the accessible name; "No results" is a live `role="status"`.
- Collapsed labels stay in the accessibility tree (visually hidden, never `display:none`); `title` gives a pointer tooltip fallback.
- Disabled items use `aria-disabled` and are skipped by keyboard navigation. The Drawer is a native dialog and returns focus to the mobile toggle.

## 6. Required tests

Groups/order; current item and `activeHref`/`isActive`; onSelect button; disabled items; nested items; group counts and disclosures; sections and separators; filter (highlight, groups kept, no results); collapse toggle + controlled/uncontrolled + callback; Mod+\ shortcut (and ignored in inputs); mobile Drawer and `drawerBelow`; sticky opt-out; persistence of collapsed and open branches; keyboard arrows/Home/End/type-ahead; footer/title; linkComponent; composition API; no `aria-current` on other items.

## Keyboard shortcuts

Configured with the `shortcuts` prop (action to keys, or `false`) or `config.shortcuts.overrides` on the provider. Arrows, Home, End, Enter, Space, Escape and Tab stay fixed for ARIA navigation and are not remappable.

| Id | Default key | Remappable |
| --- | --- | --- |
| `Sidebar.toggle` | `Mod+\` | yes (`shortcut={false}` turns it off) |

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-10",
  "declaration": "No third-party source code consulted or copied; implemented from native HTML landmarks and the project's own sidebar spec.",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/",
    "https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/",
    "https://html.spec.whatwg.org/multipage/sections.html"
  ],
  "assistedBy": null
}
```
