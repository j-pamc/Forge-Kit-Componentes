# Spec: Menu (surface, click trigger and context-menu trigger)

- Tier: A (Núcleo) · configKey: `components.defaults.Menu`
- Spec source: APG Menu Button (A16); A17 (the same engine with cursor triggers); primitives P2 LayerStack, P6 Typeahead, P7 Positioner
- Status: approved for implementation (2026-11-08); trigger modes merged (2026-11-27, MG1)
- Contracts: `packages/react/src/Menu/component.json`
- Ready when (T6.9): **never the only path** — see rule 18

## 1. Purpose

One menu engine, one public component:

- **Surface** — `Menu` with no `trigger` is the bare `role="menu"` surface (items, roving focus, keyboard, submenus); exported so B19 (Menubar) reuses it.
- **Click** — `Menu` with `trigger={<Button>…</Button>}` renders a trigger and anchors the menu to it (the former `DropdownMenu`).
- **Context menu** — `Menu` with `trigger="contextmenu"` wraps an area opened from right-click / long-press / Shift+F10 at the cursor (the former `ContextMenu`).

`Menu` is the only menu component: the `trigger` prop selects the mode.

**Menu model (TASK-052).** Every menu surface takes `items: MenuItem[]` (action, checkbox, radio, separator, submenu). `Menubar` groups the same entries under its top-level `items`; `Menu` with a click/context trigger takes a flat `items` list; `ContextMenu` is the same engine with a cursor anchor. `Command` is intentionally different: it is a filterable combobox over `commands` inside a dialog, not a menu.

## 2. Modes

### Click (default)

```tsx
<Menu
  items={items}
  trigger={<Button>Actions</Button>}
  open={open}
  onOpenChange={setOpen}
/>
```

`trigger` is cloned with the menu-button semantics. The trigger keeps its own `onClick`/`onKeyDown` (they run first and can `preventDefault`). `defaultOpen` starts uncontrolled menus open.

### Context menu

```tsx
<Menu items={items} trigger="contextmenu">
  <div className="card">Right-click, long-press or press Shift+F10</div>
</Menu>
```

The children are the listening area. The menu opens at the pointer (or below the focused child for the keyboard path) through a zero-size fixed anchor. `open`, `defaultOpen` and `onOpenChange` work here too; `className`, `style` and the remaining native `<div>` attributes land on the area.

### Surface (internal/reused)

```tsx
<Menu items={items} label="Project actions" anchor={anchorElement} onClose={close} />
```

Without `trigger`, `Menu` is the surface used by Menubar and submenus.

## 3. Structure DOM

```html
<!-- click mode -->
<div class="fkc-menu-root fkc-dropdown-menu" data-fkc-open>
  <button class="fkc-menu-trigger" aria-haspopup="menu" aria-expanded="false" aria-controls="{menuId}">Actions</button>
  <!-- open: Portal (into an open <dialog>, A14) -->
  <div class="fkc-menu-presence">
    <div class="fkc-menu" role="menu" id="{menuId}" aria-labelledby="{triggerId}" data-fkc-placement="bottom-start">
      <button class="fkc-menu__item" role="menuitem" tabindex="0" data-fkc-state="active">
        <span class="fkc-menu__label">Delete</span><span class="fkc-menu__shortcut">Del</span>
      </button>
      <button class="fkc-menu__item" role="menuitemcheckbox" aria-checked="true">…</button>
      <button class="fkc-menu__item" role="menuitemradio" aria-checked="false">…</button>
      <div class="fkc-menu__separator" role="separator"></div>
      <button class="fkc-menu__item" role="menuitem" aria-haspopup="menu" aria-expanded="false">
        <span class="fkc-menu__label">More</span><svg class="fkc-menu__chevron fkc-icon--directional">…</svg>
      </button>
      <div class="fkc-menu" role="menu">…submenu (1 level, A16)…</div>
    </div>
  </div>
</div>

<!-- context-menu mode -->
<div class="fkc-menu-root" data-fkc-trigger="contextmenu" data-fkc-open data-fkc-long-press>
  …children…
  <span class="fkc-menu-anchor" aria-hidden="true" style="position:fixed;left:X;top:Y;width:0;height:0"></span>
</div>
```

Parts — surface: `root`, `item`, `label`, `shortcut`, `separator`, `chevron`. Click mode: `root`, `trigger`, `presence`. Context mode: `root`, `anchor`.
Attributes: `data-fkc-trigger` (`contextmenu`), `data-fkc-open`, `data-fkc-state` (`active`), `data-fkc-variant` (`danger`), `data-fkc-placement`, `data-fkc-long-press` (while a touch long-press is pending).

The `fkc-dropdown-menu*` and `fkc-context-menu*` classes stay on the DOM as styling hooks for the click and context modes.

## 4. Item model (shared by all modes)

```ts
type MenuItem =
  | { type?: 'action'; id; label: ReactNode; textValue?; disabled?/hidden?: boolean | (() => boolean);
      shortcut?; variant?: 'default'|'danger'; onSelect?: (id) => void }
  | { type: 'checkbox'; …; checked: boolean; onChange?: (checked: boolean) => void }
  | { type: 'radio';    …; checked: boolean; onChange?: () => void }
  | { type: 'separator'; id }
  | { type: 'submenu';  …; items: MenuItem[] }
```

`textValue` is the plain string used by typeahead when `label` is a node. `disabled`/`hidden` accept functions so consumers can compute them from live state (A16).

## 5. Behaviour (testable rules)

1. **Trigger:** `aria-haspopup="menu"` + `aria-expanded` + `aria-controls`; opens on click, `Enter`, `Space`, `ArrowDown` (first item) and `ArrowUp` (**last** item) — APG menu button.
2. **Roving focus:** exactly one item with `tabindex="0"` (the active one); focus follows keyboard moves; the menu is a single tab stop.
3. **Movement:** `ArrowDown`/`ArrowUp` wrap and skip `disabled`; `Home`/`End` jump to first/last; **typeahead** via P6 (prefix jump, skips disabled, 500ms buffer). A node label is matched through `textValue`.
4. **Activate:** `Enter`/`Space` on an action item → `onSelect(id)` → close → focus returns to the trigger (WCAG 2.4.3).
5. **Submenu:** a submenu item renders a directional chevron; `ArrowRight`/`Enter` opens it (parent `aria-expanded="true"`, focus its first item); `ArrowLeft` or `Escape` closes **only** the submenu and returns focus to the parent item; a second `Escape` closes the whole menu.
6. **Tab** closes the menu without preventDefault (focus continues naturally).
7. **checkbox/radio:** `role="menuitemcheckbox"`/`menuitemradio` + `aria-checked`; `Enter`/`Space` fires `onChange` and the menu **stays open**; action items close.
8. **`hidden`** items are not rendered; **`disabled`** items render `aria-disabled`, are skipped by arrows/typeahead, and activation is a no-op.
9. **`variant: 'danger'`** → `data-fkc-variant="danger"` (a style hook only — the label carries the meaning, never colour alone); `shortcut` renders in `.fkc-menu__shortcut`.
10. **LayerStack (P2):** the menu tree is one layer — `Escape` and outside `pointerdown` close it and return focus to the trigger; while a submenu is open `Escape` closes the submenu first (propagation stopped at the menu).
11. **Positioning (P7):** `placement` default `bottom-start`, offset 4; the surface flips/shifts inside the viewport; the menu portals into an open `<dialog>` (A14).
12. **ContextMenu triggers:** `contextmenu` (right click, default prevented), **500ms touch long-press** (cancelled by movement >10px or pointerup before the threshold), `Shift+F10` and the `ContextMenu` key.
13. **Cursor anchoring:** a zero-size fixed anchor at the pointer coordinates (keyboard: at the focused element) positions the menu below-right of the cursor; P7 flips it when it would leave the viewport.
14. **`open` / `defaultOpen` / `onOpenChange`** work in both trigger modes; `onOpenChange` fires on every open/close. A controlled menu stays where its owner puts it.
15. **No loose strings:** all visible text is item content from the consumer; no copy of ours (no new message keys).
16. **One engine:** the three modes share the same Menu engine (`MenuSurface`, `MenuButton`, `MenuContext`); `defaultOpen`/`open`/`onOpenChange` work in the click and context modes.
17. **Native attributes:** in context mode `className`, `style` and the remaining `<div>` attributes land on the listening area. In click mode they land on the wrapper root.
18. **Never the only path (ready-when):** a context menu is additive — the same `items` must be renderable as a visible menu by the consumer, and keyboard invocation (Shift+F10 / ContextMenu key) is supported inside the component. The spec forbids relying on the context menu alone for an action (usage rule, documented).
19. **Context-menu edge cases:** a right click is handled by the innermost context menu only (the event does not propagate to an outer one); the click that ends a touch long-press is swallowed so it does not activate the control under the menu (a new pointerdown clears the flag, so a suppressed browser click cannot eat the next real click); keyboard invocation with no focused child anchors to the wrapper's first child (the wrapper has no box); setting `disabled` closes an open menu and drops a pending long-press; closing returns focus to the control focused before opening and never to `<body>`.
20. **Focus cue:** the trigger shows the focus ring only on `:focus-visible`; opening with the mouse must not paint a ring. `user-select: none` applies to the listening area only while a touch long-press is pending (`data-fkc-long-press`), not for the whole open state.
21. **Click-mode details:** the layer calls the latest `onOpenChange`; Escape returns focus to the trigger, an outside press does not (focus stays where the user clicked). Menus are capped at 60 dvh and borders use the stroke token.
22. A shrinking item list re-clamps the roving index; menus stop colour transitions under reduced motion and keep the active row and border visible in forced-colors mode. Menubar follows its list: a removed id leaves one roving tab stop and a removed open menu closes its layer.

## 6. A11y

- Menu button pattern: `aria-haspopup`, `aria-expanded`, `aria-controls`; menu labelled by the trigger (or `label`).
- Single tab stop, real focus on the active item, disabled items announced via `aria-disabled`.
- Checkbox/radio states exposed with `aria-checked`; separators are `role="separator"` (not focusable).
- Keyboard path for context menus (Shift+F10) so pointer users are never privileged.
- The submenu chevron is decorative (`aria-hidden`): `aria-haspopup`/`aria-expanded` carry the meaning.

## 7. Required tests

Trigger aria + open paths (click/Enter/Space/ArrowDown/ArrowUp→last); defaultOpen and controlled open for click and context modes; roving tabindex; arrows wrap + skip disabled; Home/End; typeahead jump (string labels and `textValue` nodes, skipping disabled); submenu chevron; activate → onSelect + close + focus return; Space; Escape; Tab closes; checkbox/radio stay open; hidden not rendered; disabled no-op; danger attr + shortcut; submenu open/close/Escape-two-step; outside click closes; ContextMenu: contextmenu/Shift+F10/ContextMenu key/long-press (500ms, cancelled by movement); cursor anchor coordinates; className/style/rest forwarded; `data-fkc-long-press` only while pending; Escape closes.

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the APG menu button pattern description and our own P2/P6/P7 primitives",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/",
    "https://www.w3.org/WAI/ARIA/apg/patterns/menu/"
  ]
}
```
