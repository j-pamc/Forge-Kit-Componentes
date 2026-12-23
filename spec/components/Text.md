# Spec: Text

- Tier: A (Núcleo)
- Spec source: Design tokens (typography, color)
- Status: documented from the implementation (2026-11-12); rich content added 2026-11-26; the code and its tests are authoritative
- Component: `packages/react/src/Text.tsx`

## 1. Purpose

Body copy with token-based size and semantic color. Text also renders a safe HTML subset and a small Markdown dialect, so content from a CMS or an editor can be shown without `dangerouslySetInnerHTML`.

## 2. Props

`size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'` (md) · `color?: 'default' | 'muted' | 'disabled' | 'primary' | 'success' | 'warning' | 'danger' | 'info'` (default) · `truncate?: boolean` (false) · `lines?: number` · `as?: 'p' | 'span' | 'div'` (p) · `className?` · `html?: string` · `markdown?: string` · `children?`.

## 3. Behaviour (testable rules)

1. Renders the `as` element (default `p`) with `fkc-text` and `data-fkc-size`.
2. `color="default"` sets no attribute; other values set `data-fkc-color`.
3. `truncate` sets `data-fkc-truncate` (single line with ellipsis in CSS).
4. `lines` is a whole number (2.5 reads as 2); 0, negatives and NaN mean not set; the text can shrink in a flex row and wraps long words.
5. `html` renders only `b`, `strong`, `i`, `em`, `u`, `s`, `del`, `mark`, `code`, `kbd`, `a`, `br`, `sub`, `sup`, `small` and `span`. Other elements are unwrapped and their text kept; `script`, `style`, `iframe`, `object`, `embed`, `template`, `noscript`, `textarea` and `title` are removed with their content.
6. HTML attributes other than `href`, `target` and `title` are dropped, including every `on*` handler. Links accept `http(s)`, `mailto` and relative URLs; `javascript:` and other schemes lose the anchor and keep the label. `target="_blank"` always adds `rel="noopener noreferrer"`.
7. The browser parses HTML with `DOMParser`; the server uses a small tokenizer. Both build React elements directly — never unsanitized `dangerouslySetInnerHTML`.
8. `markdown` supports inline `**bold**`, `*italic*` / `_italic_`, `~~strike~~`, `` `code` `` and `[label](url)` with the same link rules. An emphasis marker inside a word or next to a space is plain text, so `snake_case_name` and `2*3*4` stay as written. Blocks are paragraphs (blank line), `- ` / `* ` bullets, `1. ` ordered lists, `> ` quotes and `#`–`###` headings rendered with the library Heading. Two trailing spaces become a line break.
9. `- [ ]` and `- [x]` task items render as read-only checkmarks (`input[type=checkbox]` disabled) and expose `data-fkc-task` / `data-fkc-checked` on the item.
10. Block content from `html`/`markdown` renders a `div.fkc-text--prose` (even when `as` is `p` or `span`); inline content keeps the `as` element. Prose spacing, list indentation, quote border, code background and mark colour live in `typography.css`.
11. `html` and `markdown` win over `children`. A development warning is emitted when both rich props are given or when either is given alongside `children`; `html` wins over `markdown`.

## 4. A11y

- Color never carries meaning alone: pair `danger`/`success` text with words or an icon.
- Prose quotes keep a visible inline-start border; task checkboxes are disabled (read-only) so they are announced as state, not controls.
- Links keep their visible text when an unsafe URL is dropped, so no information disappears.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-12",
  "declaration": "No third-party source code consulted or copied; written from the implementation in this repository",
  "referencesConsulted": []
}
```
