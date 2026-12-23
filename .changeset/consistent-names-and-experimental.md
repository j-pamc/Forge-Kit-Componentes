---
"@forgekc/core": major
"@forgekc/react": major
---

Consistent prop names, a smaller public surface and a `CookieBanner` that remembers for you.

- **Dialog, Drawer:** `persist` is the storage key of the resized size (`persist="filters"`), as in Sidebar, Resizable and Alert. It was a boolean that used the title.
- **ThemeSwitcher:** `persist` is now `applyToPage`, because it also decides whether the mode is applied to the page.
- **Toggler:** `pressed`, `defaultPressed` and `onPressedChange` are now `checked`, `defaultChecked` and `onChange`, as in Switch and Checkbox.
- **Chip:** `onSelectedChange` is now `onSelect`.
- **CookieBanner:** `onConsent` is also called once on mount with the stored choice, and the banner comes back when there is an optional category the visitor was never asked about. The stored value is now `{ accepted, asked }`; an answer in the earlier format is asked again.
- **Experimental:** `Flow`, `Hierarchy`, `Pipeline` and `Gantt` may change in any release.
- **Internal modules** are no longer importable from `@forgekc/react/components/*`, and `useGanttShortcuts` and `useKanbanShortcuts` left the main entry.
