# Spec: Tabs

- Tier: A (Núcleo) · configKey: `components.defaults.Tabs`
- Spec source: APG Tabs pattern
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/Tabs/component.json`

## 1. Purpose

Tabbed panels with the APG keyboard map; items model (`label`, `badge`, `content`) so badges and lazy panels are first-class. The `document` variant is the editor-style strip (close, add, reorder) that replaces WorkspaceTabs; panels are optional, so it can be used as a strip only.

## 2. Structure DOM

```html
<div class="fkc-tabs" data-fkc-variant="line" data-fkc-orientation="horizontal">
  <div class="fkc-tabs__list" role="tablist" aria-orientation="horizontal">
    <button class="fkc-tabs__tab" role="tab" id="{tabId}" aria-controls="{panelId}"
            aria-selected="true" tabindex="0" data-fkc-state="active">
      <span class="fkc-tabs__label">General</span>
      <span class="fkc-tabs__badge">3</span>
    </button> …
  </div>
  <div class="fkc-tabs__panel" role="tabpanel" id="{panelId}" aria-labelledby="{tabId}" tabindex="0">
    …
  </div>
</div>
```

Document tabs wrap each tab (and its close control) in `.fkc-tabs__item`, add `.fkc-tabs__add` at the end and use the same element classes with the legacy `fkc-workspace-tabs__*` names for compatibility. The strip sits in `.fkc-tabs__viewport`, which draws the fade edges and hosts the optional scroll buttons.

Parts: `root`, `viewport`, `list`, `item`, `tab`, `icon`, `label`, `badge`, `dirty`, `close`, `add`, `scroll`, `panel`.
Attributes: `data-fkc-variant` (line|pill|enclosed|document), `data-fkc-orientation` (horizontal|vertical), `data-fkc-state` (`active`), `data-fkc-dirty`, `data-fkc-drop` (before|after), `data-fkc-dragging`, `data-fkc-overflow-start`/`data-fkc-overflow-end`, `data-fkc-side` (start|end on scroll buttons).

## 3. Props

`items: { id, label, badge?, disabled?, content?, closable?, icon?, dirty? }[]` · `value?`/`defaultValue?`/`onChange?` · `variant?` ('line' | 'pill' | 'enclosed' | 'document') · `orientation?` ('horizontal') · `activation?` ('auto' | 'manual') · `lazy?` (true) · `keepMounted?` (false) · `scrollable?` (false) · `onClose?`/`onAdd?` · `reorderable?`/`onReorder?` · `texts?` · `label?` (tablist name when needed). A `content` that is omitted renders no panel at all.

## 4. Behaviour (testable rules)

1. **Roving tabindex:** one tab stop — the selected tab has `tabindex="0"`, the others `-1`; the panel is the next tab stop (`tabindex="0"`), so **Tab leaves the tablist for the panel** (APG).
2. **Keyboard:** arrows move focus (Left/Right horizontal — **swapped under `[dir="rtl"]`** — Up/Down vertical), Home/End jump to first/last enabled; disabled tabs are skipped.
3. **Activation:** `auto` (default) selects on focus movement; `manual` moves focus only and needs `Enter`/`Space`.
4. **Panels:** `lazy` (default) renders only the selected panel; `keepMounted` renders every panel and hides the inactive ones with `hidden` (never `display:none` on the active one).
5. **`value`** controlled, `defaultValue` initial; `onChange` fires on every selection (never for disabled tabs).
6. **Badge** is content in `.fkc-tabs__badge` (no copy of ours); **scrollable** lists scroll horizontally with the focused tab scrolled into view (`scrollIntoView({ block: 'nearest', inline: 'nearest' })`).
7. **No loose strings.**
8. The roving tab stop follows the selected tab when a controlled `value` changes or the list changes.
9. A `value` that is not among the items selects the first item, so the strip is never left with no selection.
10. With `onClose`, a closable item shows a close button; closing the active tab activates its neighbour (right, else left). `Delete` and `Mod+W` close the focused closable tab, and middle click closes it too.
11. `onAdd` shows a "+" button at the end of the strip. A `dirty` item shows the unsaved text and a dot; `icon` is rendered before the label.
12. `onReorder` enables `Alt+Arrow` reordering with a polite announcement; `reorderable` additionally enables pointer drag with a drop indicator (`before`/`after`). Both paths call `onReorder` with the ordered ids.
13. When the tabs do not fit, the viewport scrolls and shows fade edges plus start/end scroll buttons; the focused tab is scrolled into view (rule 6).

## 5. A11y

- `role="tablist"/"tab"/"tabpanel"` with `aria-selected`, `aria-controls`/`aria-labelledby`, `aria-orientation`.
- Panel is focusable (tabindex 0) so its content is reachable right after the tablist.
- Selection never relies on colour alone: `aria-selected` + `data-fkc-state`.
- A tablist owns only tabs: with close buttons, the tablist is a hidden sibling that owns the tabs through `aria-owns`, and the buttons stay outside it.
- Close and add controls have accessible names from the text registry; the unsaved marker is text plus a dot.
- Reordering is keyboard reachable; pointer drag is never the only path. The reorder announcement is polite.

## 6. Required tests

Structure and ids/labels wired; single tab stop; arrows with RTL swap (set `dir` and assert direction); Home/End and disabled skip; auto vs manual activation; lazy vs keepMounted (`hidden`); onChange not fired for disabled; badge content; scrollIntoView called for the focused tab (jsdom stub); close activates the neighbour; add button; pointer drag calls `onReorder`; an invalid `value` selects the first item; optional panels.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the APG tabs pattern description",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/tabs/"]
}
```
