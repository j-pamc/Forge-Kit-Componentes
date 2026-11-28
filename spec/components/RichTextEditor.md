# Spec: RichTextEditor

- Tier: A (Núcleo) · configKey: `components.defaults.RichTextEditor`
- Spec source: WAI-ARIA `aria-describedby` and `aria-invalid`; allowlist HTML sanitization
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/RichTextEditor/component.json`

## 1. Purpose

A rich text editor that works out of the box: it provides the label, the error convention, a grouped toolbar, paste normalisation and a safe HTML sanitizer. The built-in engine is a `contenteditable` region driven by browser editing commands; `renderEditor` remains available for applications that bring their own engine.

## 2. Structure DOM

```html
<div class="fkc-rich-text-editor" data-fkc-invalid="">
  <span class="fkc-rich-text-editor__label" id="rte-label">Notes</span>
  <div class="fkc-rich-text-editor__frame">
    <div class="fkc-rich-text-editor__toolbar" role="toolbar">…</div>
    <div class="fkc-rich-text-editor__editor fkc-rich-text-editor__editable"
         id="rte-editor" role="textbox" aria-multiline="true"
         aria-labelledby="rte-label" contenteditable="true"
         data-placeholder="Write something…"></div>
  </div>
  <span class="fkc-rich-text-editor__hint" id="rte-hint">…</span>
  <span class="fkc-rich-text-editor__error" id="rte-error">…</span>
  <input type="hidden" name="notes" value="<p>Hello</p>">
</div>
```

Parts: `root`, `label`, `toolbar`, `editor`, `content`, `editable`, `image-toolbar`, `table-toolbar`, `source`, `hint`, `error`. Attributes: `data-fkc-invalid`, `data-fkc-disabled`, `data-fkc-readonly`. Inserted images use `img[src, alt, data-align, data-size]`; the optional floating image toolbar renders inside the frame with class `fkc-rich-text-editor__image-toolbar`. Tables use `table`, `thead`, `tbody`, `tr`, `th` and `td`; the floating table toolbar uses `fkc-rich-text-editor__table-toolbar` and source mode uses `textarea.fkc-rich-text-editor__source`.

## 3. Props

`renderEditor?: (api: { id; value; onChange; disabled; labelId }) => ReactNode` · `value?: string` · `defaultValue?: string` · `onChange?: (html: string) => void` · `onSave?: (html: string) => void` · `label?: string` · `hint?: string` · `error?: boolean | string` · `errorMessage?: string` · `disabled?: boolean` · `readOnly?: boolean` · `name?: string` · `toolbar?: (string | string[])[] | false | ReactNode` · `minHeight?: number | string` · `maxHeight?: number | string` · `showCount?: boolean` · `placeholder?: string` · `allowedTags?: string[]` · `allowedAttributes?: Record<string, string[]>` · `onImageUpload?: (file: File) => Promise<{ src: string; alt?: string }>`. When `renderEditor` is omitted the built-in engine mounts. The module also exports `htmlToMarkdown(html)`.

## 4. Behaviour (testable rules)

1. Without `renderEditor`, the editor renders a `div` with `contenteditable="true"`, `role="textbox"`, `aria-multiline="true"` and `aria-labelledby` pointing at the visible label. `readOnly` and `disabled` render `contenteditable="false"`; `readOnly` also hides the toolbar.
2. Toolbar buttons and shortcuts run `document.execCommand` through one `run(cmd, value)` helper: bold, italic, underline, strike, ordered/bullet/task lists, alignment, `formatBlock` (headings, quote, pre), `createLink`, `removeFormat`, undo and redo. Shortcuts: `Mod+B`, `Mod+I`, `Mod+U`, `Mod+Shift+X`, `Mod+Shift+7`, `Mod+Shift+8`, `Mod+Shift+9`, `Mod+K`, `Mod+Z` and `Mod+Shift+Z`.
3. The link button and `Mod+K` open a Popover with an Input for the URL; the URL must use `http`, `https` or `mailto`. There is no `window.prompt`.
4. Toolbar `aria-pressed` comes from `document.queryCommandState`; the heading Select follows `queryCommandValue('formatBlock')` and both update on `selectionchange` while the selection is inside the editor.
5. `value` is controlled and `defaultValue` initial; `onChange(html)` fires on input after 150 ms and always receives sanitized HTML. The built-in DOM is only replaced when an external `value` differs from the last emitted HTML, so typing does not move the caret.
6. Paste turns plain text into paragraphs (one per line) and sanitizes HTML after reducing Word/Google Docs markup to structure: block containers become paragraphs, styles and classes are dropped, spans/fonts are unwrapped, styled bold/italic/underline/strike becomes semantic tags, and unsafe links are removed.
7. An empty editor shows the placeholder through `:empty::before { content: attr(data-placeholder) }`.
8. A task list is a `ul[data-task-list]` whose `li` items carry `data-checked` and a `contenteditable="false"` checkbox span. Clicking the checkbox toggles the item, and `Mod+Shift+9` or the toolbar button toggles the task-list state around the selection.
9. A hidden input with `name` carries the sanitized HTML for forms.
10. Every value passed to `onChange`, and the hidden input, is sanitized by the exported `sanitizeHtml(html, { allowedTags, allowedAttributes })`: it parses in a `<template>` with `DOMParser` (no scripts execute), keeps `p, br, strong, b, em, i, u, s, h1-h3, ul, ol, li, blockquote, pre, code, a, span, img, table, thead, tbody, tr, th, td`, keeps `a[href http(s)/mailto, title, target]`, `img[src, alt, data-align, data-size]`, `th[colspan, rowspan]`, `td[colspan, rowspan]` and a `style` attribute only for `text-align`, adds `target="_blank"` and `rel="noopener noreferrer"` to links, removes event handlers and `javascript:`, `data:` and `vbscript:` URLs (image `src` keeps only `http(s)`, relative, `blob:` and `data:image`), and returns the cleaned HTML. `colspan`/`rowspan` are kept only as positive integers. With no `DOMParser` it returns the text content escaped.
11. In `readOnly` mode the sanitized HTML is rendered by walking the parsed DOM with `createElement`, never with `dangerouslySetInnerHTML` or `innerHTML`.
12. Sanitising drops `script`, `style`, `template`, `noscript`, `iframe`, `object`, `embed`, `textarea` and `title` elements together with their text instead of unwrapping them.

## 4a. Images (ED3)

13. The toolbar `image` command opens a Popover titled "Insert image" with `Upload` and `URL` tabs. Upload offers a file input and a drop zone; URL offers an Input. Both share an alt-text field and size (`small` ≈ 200 px, `medium` ≈ 400 px, `large` ≈ 600 px, `full` width) and alignment (`left`, `center`, `right`) controls.
14. `onImageUpload(file)` persists an image and returns `{ src, alt? }`. Without it the editor inserts a `blob:` object URL that lives only while the component is mounted and logs a development warning explaining that a persistent handler is required. Object URLs are revoked on unmount.
15. Pasting an image file from the clipboard, or dropping an image file into the editable region, inserts it at the caret or drop point through the same upload/resolve path. Other clipboard content keeps the existing paste rules.
16. Clicking an inserted image selects it and opens a floating toolbar with size, alignment, alt-text and remove actions. The selected image is marked only in the live DOM; all changes are emitted as sanitized HTML.
17. Images are serialized as `img[src, alt, data-align, data-size]`. Inline `style`, `width` and `height` are not kept: CSS maps `data-size` and `data-align` to presentation. `data-size` accepts `small`, `medium`, `large` and `full`; `data-align` accepts `left`, `center` and `right`.
18. The sanitizer accepts only image sources with an `http(s)`, relative, `blob:` or `data:image` URL. `javascript:`, `data:text/html`, `vbscript:` and other schemes are stripped.

## 4b. Tables, context menu, source and save (ED4)

19. The `table` toolbar command inserts a 3×3 table (`thead` with one header row and `tbody` with two rows) at the caret and places the caret in its first cell. With the caret in a cell, a floating `table-toolbar` offers insert row above/below, insert column left/right, delete row, delete column and delete table. Deleting the last row or the whole table leaves a paragraph ready for typing.
20. Inside a table, `Tab` moves to the next cell and `Shift+Tab` to the previous one. `Tab` in the last cell appends a row and moves to its first cell. Table operations work directly on the editable DOM and emit sanitized HTML.
21. Right-clicking the editable region, or long-pressing it on touch, opens the library `ContextMenu` named by the registry. It offers Cut, Copy, Paste, Paste as plain text and Select all; when the target is a table cell it also offers all table actions. Clipboard actions restore the saved range first. The same context menu wraps the built-in engine, `renderEditor` and read-only content, so right-click works in every editor mode.
22. The source toggle in the toolbar replaces the editable region with a monospace `textarea` containing pretty-indented sanitized HTML. Editing it is local; switching back compacts the indentation, re-sanitizes the HTML, loads it into the editable region and emits it through `onChange`.
23. `onSave(html)` fires on `Mod+S` and `Mod+Enter` with sanitized HTML (the source draft in source mode). `preventDefault` is called only when `onSave` is provided.
24. `htmlToMarkdown(html)` is exported from the RichTextEditor module. It converts headings, bold, italic, strike, inline code, links, ordered/bullet/task lists (`- [ ]` and `- [x]`), blockquotes and tables as GFM, matching the Markdown subset read by `Text`.
25. The toolbar stays visible while the content is long. With `maxHeight` (or the `--fkc-rich-text-editor-max-h` token) the frame is a fixed-height column: `data-fkc-max-h` marks it, only the content area scrolls (`overflow: auto`) and the toolbar sits in its own row. Without a max height the toolbar is `position: sticky` at `inset-block-start: var(--fkc-rich-text-editor-sticky-top, 0)`; a sentinel and `IntersectionObserver` set `data-fkc-stuck` on the frame so the shadow only appears while pinned. The frame never uses `overflow: hidden`, so sticky survives inside it. Floating image/menu surfaces and the table toolbar use a z-index above the sticky toolbar and keep their frame-relative coordinates.

## 4c. Context menu and clipboard (RT7)

26. A right-click anywhere in the editable content opens the library `ContextMenu` at the pointer with four groups separated by separators: Cut, Copy, Paste, Paste as plain text, Select all; Bold, Italic, Underline, Clear formatting; Insert link, Edit link, Remove link; and — only when the target or caret is inside a table — insert/delete row, insert/delete column and delete table. Shortcuts are rendered with `Kbd`. Edit link and Remove link are disabled when no link is under the caret.
27. Clipboard actions prefer `navigator.clipboard`: Copy and Cut write both `text/html` and `text/plain`; Cut removes the selected range after a successful write. Paste reads HTML/plain text and Paste as plain text reads text. When reading is unavailable or rejected (for example a missing permission), a short role-status hint "Use Ctrl+V" (platform-aware `Mod+V`) replaces the failure. Without `navigator.clipboard`, Cut/Copy fall back to the editing command.
28. `Shift+F10` and the ContextMenu key open the menu at the caret through a real `contextmenu` event. Escape closes it, focuses the editable region and restores the saved range.
29. In `readOnly` mode the menu contains only Copy and Select all. Copy works on the rendered content; Select all selects the whole read-only region through a DOM range.

## 4d. Paste

The paste pipeline (`RichTextEditor/paste.ts`) detects the source from the clipboard HTML or plain text and converts it to the editor vocabulary before sanitizing. Detection order: editor copy (`data-fkc-rte`), Word (`urn:schemas-microsoft-com:office`, `class="Mso…"`, `<o:p>`, `mso-list`), Google Docs (`docs-internal-guid-`), other HTML, then plain text (Markdown when two Markdown forms are present, PDF text when wrapped lines or `•` bullets are present, otherwise paragraphs).

| Source | Kept | Dropped or converted |
| --- | --- | --- |
| Word | headings (`MsoHeading1–3` to `h1–h3`), bold, italic, underline, nested `ul`/`ol` from `mso-list` levels (numbers and letters are ordered, `·`, `o`, `§` are unordered) | comments, `style`, `o:p` and other namespaced tags, `mso-*` declarations, list markers, empty spans |
| Google Docs | bold, italic, underline, strike from spans, nested lists from `aria-level` or `margin-left` | the `docs-internal-guid` wrapper, classes and styles |
| PDF text | paragraphs (wrapped lines joined, hyphenated words joined), `•`/`◦`/`▪`/`-`/`*` items as `ul`, `1.`/`1)`/`a)` items as `ol`, blank lines as paragraph breaks | line breaks at page width |
| Markdown text | headings, bold, italic, strike, inline code, links, nested lists, blockquotes, fenced code | Markdown syntax |
| Other HTML | the editor allow-list from the normaliser: paragraphs, headings, emphasis, lists, quotes, code, links, tables | classes, inline styles except bold/italic/underline/strike and text alignment, scripts, event handlers, unsafe links |
| Editor copy | the copied HTML unchanged, sanitized only | nothing else; `data-fkc-rte` is removed |
| Plain text (Ctrl+Shift+V, Paste as plain text) | one paragraph per line | no other conversion |

## 5. A11y

The visible label is associated with the editable region through `aria-labelledby`/`id`; an app editor can pick up the same label through `labelId`. Hint and error text are announced through `aria-describedby`, while `aria-invalid` marks the invalid state. The toolbar is a named toolbar with pressed states, and task-list checkboxes expose `role="checkbox"` and `aria-checked`. Read-only content stays in the accessibility tree as a non-editable textbox. The image Popover is a named dialog with APG tabs, the image toolbar is a named toolbar, and size/alignment buttons expose `aria-pressed`. Upload errors are announced through `role="alert"`, and the upload progress is a `role="status"` message.

## 6. Required tests

Built-in `contenteditable` with role and label; toolbar calls `execCommand`; typing emits sanitized HTML after the debounce with script tags stripped; read-only and disabled switch `contenteditable` to `false`; link Popover replaces `window.prompt`; task-list toggle and checkbox click; paste normalisation; labelled wrapper and editor API; hint/error ids and `aria-invalid`; registry label and provider override; toolbar slot; sanitizer allowlists, URL protocols and server fallback; sanitized `onChange`; read-only DOM elements; hidden input; disabled state. Images: the Popover tabs and URL insertion; pasted and dropped image files call `onImageUpload` and insert `img`; the object-URL fallback warns without a handler; unsafe returned or persisted `src` is stripped; the image toolbar changes `data-size` (and alt); `data-align`/`data-size` allow-lists. Tables: inserting a 3×3 table and adding a row from the floating toolbar; `Tab` moves to the next cell and appends a row from the last cell; table tags and numeric `colspan`/`rowspan` survive sanitization. Source mode: the textarea round-trips content. Save: `Mod+S` and `Mod+Enter` call `onSave` with sanitized HTML. Export: `htmlToMarkdown` on a sample document. Sticky toolbar: the CSS declares `position: sticky` and the sticky-top token; `maxHeight` sets `data-fkc-max-h` and the content scrolls; a mocked `IntersectionObserver` toggles `data-fkc-stuck`. Table toolbar: the insert/delete actions use the dedicated `tableRowAbove`, `tableRowBelow`, `tableColumnLeft`, `tableColumnRight`, `tableRowDelete`, `tableColumnDelete` and `tableDelete` icons, with destructive buttons using the danger hover colour. Context menu: right-click opens the clipboard, formatting, link and table groups with `Kbd` shortcuts; table entries appear only inside a table; `Shift+F10`/ContextMenu open at the caret and Escape returns focus; read-only keeps only Copy and Select all; clipboard reads and writes are mocked and the missing-permission hint appears.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/",
    "https://www.w3.org/TR/wai-aria-1.2/#aria-invalid"
  ],
  "assistedBy": null
}
```
