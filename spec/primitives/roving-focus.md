# Spec: RovingFocus (primitive P5)

- Primitive: P5 (file 01, section 2) · Package: `@forgekc/behaviors`
- Spec source: W3C ARIA APG — *Keyboard Interface* (roving tabindex), WAI-ARIA practices for toolbars/tabs/radio groups
- Status: approved for implementation (2026-11-08)
- Consumers: Tabs (T6.11), Toolbar (B17), segmented controls; native radios/checkboxes deliberately do NOT use it (platform-first, ADR-0001)

## 1. Purpose

Keep exactly **one** tab stop inside a composite widget: the "active" item has `tabindex="0"`, all others `tabIndex = -1`; arrow keys move the active item, Tab enters/leaves the widget as a whole.

## 2. API

```ts
createRovingFocus(container: HTMLElement, {
  selector?: string;                      // default: 'button, [role="option"], [role="tab"], a[href], input'
  orientation?: 'horizontal' | 'vertical' | 'both';   // default 'vertical'
  loop?: boolean;                          // default true
  direction?: 'ltr' | 'rtl' | 'auto';      // default 'auto' (reads closest [dir])
  onIndexChange?: (index: number) => void
}) => {
  update(): void;                          // re-collect items (after DOM changes)
  focusIndex(index: number): void;
  currentIndex(): number;
  destroy(): void;
}
```

## 3. Behaviour (testable rules)

1. **On creation:** items are collected with `container.querySelectorAll(selector)` in DOM order; the first enabled item becomes active (`tabindex="0"`), every other item gets `tabindex="-1"` (overwriting nothing else).
2. **Keys (keydown listener on the container):**
   - `ArrowDown`/`ArrowRight` → next enabled item; `ArrowUp`/`ArrowLeft` → previous.
   - **RTL:** `ArrowRight` and `ArrowLeft` swap meaning when `direction` resolves to `rtl` (or `auto` with `dir="rtl"` on an ancestor).
   - `Home` → first enabled; `End` → last enabled.
   - Movement **skips disabled items** (`disabled` attribute or `aria-disabled="true"`).
   - `loop: true` wraps around; `false` stops at the ends.
   - Handled keys return/consume (listener calls `preventDefault()`); unhandled keys are ignored.
3. **Focus follows the active item:** moving sets focus on the target (programmatic `focus()`), and `onIndexChange` fires with the new index.
4. **Pointer:** `pointerdown` on an item makes it the active item (tabindex transfer) without focusing differently.
5. **`update()`** re-reads the item list (new nodes), clamps the active index and repairs tabindexes.
6. **`destroy()`** removes listeners and leaves tabindexes as-is (documented: the consumer re-mounts clean state).
7. **Deterministic:** same DOM + key sequence → same active index.

## 4. A11y

- Exactly one tab stop at all times (verified by test: count of `tabindex="0"` === 1 while mounted).
- Keys follow APG; no single-character keys here (Typeahead, P6, is composed by the consumer on top).

## 5. Required tests

Initial single tab stop, arrow movement per orientation, wrap vs stop, RTL swap, Home/End, disabled skipping, preventDefault on handled keys only, pointer activation, update() re-collection, destroy() listener removal, onIndexChange, determinism.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; original implementation from the public spec text",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/"],
  "assistedBy": null
}
```
