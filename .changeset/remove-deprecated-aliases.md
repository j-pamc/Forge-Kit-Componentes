---
"@forgekc/react": major
---

Remove the deprecated aliases left from the 2026-12 audit, before the first public release.

- `errorMessage` is gone from every field; use `error="message"` (a string `error` is the message).
- Collection props are `items` everywhere: `Tree.nodes`, `Scheduler.events`, `Gantt.tasks`, `Kanban.cards` and `Menubar.menus` were removed.
- `Select.max` → `maxSelections`; `Select.emptyMessage` → `emptyText`.
- `Hierarchy` is view-only: `onChange` and `defaultValue` were removed and `value` is required.
- `Alert` no longer accepts `tone="error"` (use `danger`); `Dialog` and `ConfirmOptions` no longer accept `tone="default"` (use `neutral`).
