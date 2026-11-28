# Spec: ContextMenu — deprecated; use Menu with trigger="contextmenu" (spec/components/Menu.md)

- Tier: A (Núcleo)
- Status: deprecated (2026-11-27, MG1); the implementation is a thin wrapper over `Menu`
- Moved to: `spec/components/Menu.md` § 2 "Modes" (context-menu mode)
- Component: `packages/react/src/ContextMenu.tsx`

## 1. Purpose

Deprecated alias for `<Menu items={items} trigger="contextmenu">{area}</Menu>`. New code must use `Menu` directly. The wrapper maps the old props and keeps the old `fkc-context-menu` class names as aliases for one major version. A menu opened by right-click, touch long-press or Shift+F10 is additive: never the only path to an action.

## 2. Props

`items: MenuItem[]` (required) · `label?` · `placement?` (`bottom-start`) · `disabled?` (false) · `open?` / `defaultOpen?` / `onOpenChange?(open)` · `children?` (the area that listens) · `className?` · `style?` · native `<div>` attributes.

## 3. Behaviour (testable rules)

1. `contextmenu` is prevented and the menu opens at the pointer; the anchor is a zero-size fixed element.
2. Touch: a press held for 500 ms opens it; moving more than 10 px before that cancels it.
3. Keyboard: Shift+F10 or the ContextMenu key opens it below the focused element (or the area itself).
4. The menu is one layer in the stack: Escape or an outside click closes it and focus returns to the element that was focused before.
5. Inside a `<dialog>` the menu portals into that dialog so it stays in the top layer.
6. `className`, `style` and the remaining native attributes belong to the listening area.
7. `user-select: none` applies only while a long-press is pending, not for the whole open state.

## 4. A11y

- Same menu semantics and arrow-key navigation as `Menu`; initial focus is the first item.
- Because a long press and a right-click are not discoverable, every action must also exist as a visible control.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-12",
  "declaration": "No third-party source code consulted or copied; written from the implementation in this repository",
  "referencesConsulted": [],
  "assistedBy": null
}
```
