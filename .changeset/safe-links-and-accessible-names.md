---
"@forgekc/styles": minor
"@forgekc/react": minor
---

Safer links and WCAG 2.2 AA fixes found by checking every story.

- **Links:** every component that renders an `href` from data drops `javascript:`, `data:` and other unknown schemes, `Scheduler` included. `Link` now accepts `tel:` and `sms:`.
- **Accessible names:** `InplaceEdit`, `TransferList` options, `Scheduler` month days, `FilterBar` and the task checkboxes of `RichTextEditor` include the text on screen. The display button of `InplaceEdit` is now named `<value>, Edit <label>`.
- **Roles:** `RadioGroup` is a `radiogroup`; an empty `TransferList` list holds no message; the close buttons of `Tabs` sit outside the tablist.
- **Sidebar:** the tree no longer jumps back to the active item after the reader scrolls it or opens another group.
- **Styles:** the track of a `Slider` with inputs keeps a usable length in a narrow box; disabled labels stay readable; month events in `Scheduler` have a 24 px target.
