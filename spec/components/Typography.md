# Spec: Typography (Text · Heading · Label · Link · Kbd · Code)

- Tier: A (Núcleo) · configKey: `components.defaults.Text` (family)
- Spec source: file 05 A39; WCAG for contrast (tokens carry it); HTML semantics for headings/links/code/kbd
- Status: approved for implementation (2026-11-08)
- Contracts: `packages/react/src/{Text,Heading,Label,Link,Kbd,Code}/component.json` (micro-contracts; one shared spec)

## 1. Purpose

The typographic primitives — every other component composes these. Elements stay semantic (`h1..h6`, `a`, `code`, `kbd`); classes carry the scale.

## 2. Structure DOM

```html
<p   class="fkc-text" data-fkc-size="sm" data-fkc-color="muted" data-fkc-truncate>…</p>
<h2  class="fkc-heading" data-fkc-size="lg">…</h2>       <!-- level is the element -->
<span class="fkc-label" data-fkc-size="sm">…</span>
<a   class="fkc-link" href="…" data-fkc-external rel="noopener noreferrer" target="_blank">…</a>
<kbd class="fkc-kbd">Ctrl+K</kbd>
<code class="fkc-code">…</code>
```

Parts: each contract has `root` only (class = `fkc-<name>`).

## 3. Props

| Component | Props | Defaults |
| --- | --- | --- |
| Text | `size?: xs\|sm\|md\|lg\|xl\|2xl`, `color?: default\|muted\|disabled\|primary\|success\|warning\|danger\|info`, `truncate?: boolean`, `lines?: number`, `as?: 'p'\|'span'\|'div'` | md / default / false / p |
| Heading | `level: 1..6`, `size?: sm\|md\|lg\|xl` (visual size independent of level), `children` | no size (level styles) |
| Label | `size?: sm\|md`, `children` | md |
| Link | `href`, `external?: boolean`, `asChild?: boolean`, `children` | false / false |
| Kbd | `keys: string[]`, `platform?: 'mac' \| 'other'` | other |
| Code | `children` (inline code) | — |

## 4. Behaviour (testable rules)

1. **Text:** `data-fkc-size`/`data-fkc-color` map to the global scales (global tokens, no Tier-3 tokens needed — contract `tokens: []`); `truncate` renders `data-fkc-truncate` (ellipsis + nowrap in CSS); `lines` above 1 renders `data-fkc-lines` and sets `--fkc-text-lines`, clamping the text to that many lines with an ellipsis (the full text stays in the DOM; `lines={1}` behaves like `truncate`, and `lines` wins over `truncate`); `as` picks the element (default `p`).
2. **Heading:** element = level (`h1..h6`, `getByRole('heading', { level })` works); `data-fkc-size` only when `size` given.
3. **Link:** plain `<a class="fkc-link">`; `external` → `target="_blank"` + `rel="noopener noreferrer"` + `data-fkc-external`; `asChild` → clone the single child with `href`, merged classes and the external attributes.
4. **Kbd:** `keys` joined per platform — `platform="mac"` renders `Mod` as `⌘` and joins without `+` (`⌘K`); `other` renders `Ctrl+K` (explicit keys join with `+`, e.g. `Shift+Enter` in both).
5. **Code:** inline `<code class="fkc-code">` — no behaviour.
6. No PT/EN text of our own anywhere (content is always the consumer's).

## 5. A11y

- Headings keep document outline semantics (level ≠ visual size — file 04).
- Links: real anchors; external opens a new tab (rel secured); contrast via `--fkc-color-link` (tested pair).
- Kbd/Code are semantic HTML — read as-is.

## 6. Required tests

Text size/color/truncate attributes + element via `as`; Heading levels and size attr; Label class/size; Link default anchor, external attributes, asChild merge; Kbd mac/other rendering; Code render.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://html.spec.whatwg.org/multipage/text-level-semantics.html"],
  "assistedBy": null
}
```
