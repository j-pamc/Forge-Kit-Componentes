---
"@forgekc/core": patch
"@forgekc/react": patch
"@forgekc/styles": patch
---

Fixes for `DataTable`, `Text`, `Gantt` and `AppShell`.

- **DataTable:** a loader that throws, or does not resolve to `{ rows }`, ends in the error state with Retry instead of loading forever. Sorting text is many times faster in long tables.
- **Text:** Markdown emphasis needs word limits, so `snake_case_name` stays as written.
- **Dates:** date formatters are reused, which makes selecting a task in a large `Gantt` faster.
- **AppShell:** the sidebar button on small screens has a margin and the bar beside it fills the row.
- The published package no longer contains story files.
