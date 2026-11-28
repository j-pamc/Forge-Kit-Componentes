# Spec: DropdownMenu — deprecated; use Menu with a trigger (spec/components/Menu.md)

- Tier: A (Núcleo)
- Status: deprecated (2026-11-27, MG1); the implementation is a thin wrapper over `Menu`
- Moved to: `spec/components/Menu.md` § 2 "Modes" (click mode)
- Component: `packages/react/src/DropdownMenu.tsx`

## 1. Purpose

Deprecated alias for `<Menu items={items} trigger={<Button>…</Button>} />`. New code must use `Menu` directly. The wrapper maps the old props and keeps the old `fkc-dropdown-menu` class names as aliases for one major version.

## 2. Props

`items: MenuItem[]` (required) · `trigger: ReactElement` (required; the button) · `label?` · `placement?` (`bottom-start`) · `open?` / `defaultOpen?` / `onOpenChange?` (controlled/uncontrolled) · `className?`.

## 3. Behaviour (testable rules)

1. The trigger is cloned with `aria-haspopup="menu"`, `aria-expanded` and `aria-controls`; its own `onClick` and `onKeyDown` still run first and can `preventDefault`.
2. Click toggles. ArrowDown, Enter and Space open with the first item focused; ArrowUp opens with the last.
3. The whole menu tree is one layer: Escape or an outside click closes it and focus returns to the trigger.
4. Without `label`, the menu is named by the trigger.
5. Inside a `<dialog>` the menu portals into it.

## 4. A11y

- APG menu button: the trigger stays in the tab order; items use roving focus inside the menu.
- The trigger must be a focusable button with an accessible name.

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
