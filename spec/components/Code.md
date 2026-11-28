# Spec: Code

- Tier: A (Núcleo)
- Spec source: HTML `code`
- Status: implementation (2026-11-27); the code and its tests are authoritative
- Component: `packages/react/src/Code.tsx`

## 1. Purpose

`Code` has two modes:

1. **Inline** — the existing `code.fkc-code` sample, used inside prose.
2. **Block** — the docs-site code block: a `figure` with an optional header (file title or language
   label plus Copy), a `<pre><code>` body, optional non-copied line numbers, highlighted lines,
   an optional wrap mode and an optional desktop-style window frame.

A `tabs` list renders several snippets (for example TSX and CSS) with the library `Tabs` look.

## 2. Props

Inline: `className?` · `children?` plus the native attributes of the `code` element.

Block: `block?` · `language?` (`tsx`, `ts`, `js`, `jsx`, `css`, `html`, `json`, `bash`; unknown
languages render plain) · `title?` · `copy?` · `lineNumbers?` · `highlight?: number[]` (1-based) ·
`wrap?` · `frame?: 'none' | 'window'` (default `'none'`) · `tabs?: CodeTab[]` ·
`texts?: { copy?, copied? }`.

A `CodeTab` has `id?`, `label`, `language?`, `title?`, `code?`/`children?`, `copy?`,
`lineNumbers?`, `highlight?` and `wrap?`.

Every component accepts the customisation contract: `useDefaults`, `useParts`, `className`, `style`,
`classNames` (`root`, `header`, `title`, `copy`, `body`, `line`), `styles`, `unstyled` and `tooltip`.

## 3. Behaviour (testable rules)

1. Renders `code.fkc-code` inline with the monospace token; block props do not change inline markup.
2. Forwards native inline attributes (`id`, `title`, `lang`, `dir`, `aria-*`) to the `code` element.
3. In block mode renders `figure.fkc-code.fkc-code--block[data-fkc-block]` with `pre > code` inside.
4. The optional header shows `title`, else the language label, and a Copy button when `copy` is set;
   Copy writes the source to the clipboard and switches to the Copied text with a live status.
5. Line numbers come from CSS generated content, so they are never part of the copied text or the
   accessible source text.
6. `highlight` adds `data-fkc-highlight` to the listed 1-based lines and a background token.
7. `wrap` switches the body from horizontal scroll to `white-space: pre-wrap`.
8. Syntax colouring is a small local tokenizer (TSX/TS/JS/JSX, CSS, HTML, JSON, bash) mapping
   keywords, strings, comments, numbers, JSX tags/attributes and punctuation to `--fkc-code-*`
   tokens. It runs only in block mode; unknown languages stay plain.
9. `tabs` renders the snippets through `Tabs`; switching tabs shows only the selected snippet.
10. Colour tokens are colour-role pairs, so syntax stays legible in light, dark and high-contrast
    themes.
11. `frame="window"` gives a block a top bar: three decorative round dots on the left, the title or
    language label in the middle and Copy on the right. The bar and dots use `--fkc-code-frame-*`
    colour tokens (with private token fallbacks) and system colours in forced colors.

## 4. A11y

- Inline `code` keeps its native semantics. Block mode uses native `figure`, `pre` and `code`.
- Copy is a native button with a visible label; the Copied confirmation is announced through a
  polite live region. The button shows a check icon and the Copied text for about 1.5 s.
- The window-frame dots are decorative (`aria-hidden`) and add no text to the accessible name.
- The line-number gutter is decorative and excluded from selection and copying.
- `Tabs` provides the APG tablist keyboard model and roving tabindex.

## 5. Tokens

`--fkc-code-bg` · `--fkc-code-fg` · `--fkc-code-border` · `--fkc-code-title-fg` ·
`--fkc-code-copy-fg` · `--fkc-code-copy-bg-hover` · `--fkc-code-keyword` · `--fkc-code-string` ·
`--fkc-code-number` · `--fkc-code-comment` · `--fkc-code-tag` · `--fkc-code-attr` ·
`--fkc-code-punct` · `--fkc-code-fn` · `--fkc-code-prop` · `--fkc-code-command` ·
`--fkc-code-flag` · `--fkc-code-line-number-fg` · `--fkc-code-line-number-width` ·
`--fkc-code-highlight-bg`.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-27",
  "declaration": "No third-party source code consulted or copied; the tokenizer adapts the repository's own site highlighter",
  "referencesConsulted": [
    "https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-code-element",
    "https://www.w3.org/WAI/ARIA/apg/patterns/tabs/"
  ],
  "assistedBy": null
}
```
