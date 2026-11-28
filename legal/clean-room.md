# Clean-room process (T0.4)

Status: **approved by the project owner (2026-11-09)**, with the market-analysis amendment in section 4 and the AI provenance deferral in section 6.
Project: Forge Kit Components (ForgeKC).
Principle: **specification from public sources, implementation from our own specification** — never from other people's code.

> This is compliance engineering, not legal advice (T0.11).

## 1. Roles

| Role | What they do | Restriction |
| --- | --- | --- |
| **Specifier** | Writes `spec/components/<Name>.md` and `spec/primitives/<name>.md` from the allowed sources (section 3) | Does not read competing library code while writing |
| **Implementer** | Writes code only from the approved spec | For hard components (section 5), ideally **not the same person** as the specifier |
| **Reviewer** | Confirms DoD, provenance and absence of contamination | Labels the PR with the full provenance record |

In a one-person project, the roles are separated **in time**: the spec is closed and versioned before the code starts, and the spec commit always precedes the first implementation commit.

## 2. Mandatory cycle per component/primitive

```
1. spec  →  spec/components/Name.md   (behavior, keyboard, ARIA, sources consulted)
2. contract → component.json          (parts, tokens, texts, specSources, provenance)
3. code    → only from 1 and 2
4. tests    → against the spec, never against another library's output
5. record   → provenance block filled in
6. scanning → CI (T1.5) green before merge
```

## 3. Allowed sources (as specification)

| Source | Use |
| --- | --- |
| W3C WAI-ARIA and ARIA Authoring Practices Guide (APG) | Keyboard patterns, roles, states |
| WCAG 2.2 | Accessibility requirements |
| WHATWG HTML | Semantics, forms, `dialog`, `inert` |
| MDN | Platform APIs and browser support |
| CSS specifications and ECMA-402 (Intl) | Styling and formatting |
| CLDR | Plural rules of the i18n motor (T3.7) |

**APG code examples:** they are a source of *pattern*, not of code. We write our implementation from the pattern's text. If any excerpt is adapted, keep the required W3C notice/license and record it in provenance.

## 4. Forbidden sources during implementation

Source code, CSS, tests and documentation text of other design systems and component libraries — for example: Radix, React Aria, Base UI, Material (MUI), PrimeNG, Bootstrap, Ant Design, Chakra, Mantine, Headless UI, Tailwind UI.

- **They may be used as a product:** a user may open the library in the browser to compare observable *behavior* (what it does when Tab is pressed).
- **Market analysis is allowed and expected (owner amendment, 2026-11-09):** read public documentation, feature lists, release notes, standards and product UI to identify the capabilities a component needs; compare alternatives at the feature level; record the required capabilities and then write **our own proposal** (API, DOM, tokens, behavior) from those requirements and the allowed standards.
- **They may not be read as code** to copy, paraphrase or "take structure inspiration from"; do not read their source, CSS, tests or documentation text while implementing.
- Every spec records a short **Functional analysis**: the capabilities identified, the alternatives evaluated, and the proposal we chose. The proposal is ours; the inputs are requirements, not code.
- Scanning tools (T0.5) cover the detectable part; the human part is covered by this process and by review.

## 5. Components with two roles (spec ≠ implementation)

Combobox · DatePicker · DataTable in grid mode · Menus · Tree · DnD · Positioner · VirtualWindow.

For these: the spec is reviewed and marked as **approved** before implementation starts, and the implementer works exclusively from it. If the spec has to change during implementation, the change is a new revision of the spec (its own commit), not a guess in the code.

## 6. Code produced with AI assistants

> **Owner decision (2026-11-09): deferred.** The `assistedBy: "ai"` provenance
> flag and the T1.5 snippet scan remain required before 1.0/T11.5, but they are
> not a condition for the current implementation phase. The deferral is
> recorded in the tracker (T0.4/T1.5). Until it is revisited, the provenance
> blocks keep `assistedBy: null` and this is a known, documented gap.

1. All code produced with AI assistants is marked in the provenance record (`assistedBy: "ai"`) **when the deferral is lifted**.
2. It **always** goes through snippet scanning (T1.5) and line-by-line human review **when the deferral is lifted**.
3. Prompt policy: never paste competing libraries' code into the prompt "to improve it"; never ask "do it like Radix does".
4. An unreviewed snippet finding blocks the merge, like any other.

## 7. Provenance record

Mandatory block in `component.json` (or at the top of the primitive's spec):

```json
"provenance": {
  "authors": ["name"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/button/"],
  "assistedBy": null
}
```

- `referencesConsulted`: only URLs from the allowed sources (section 3).
- Omissions or incomplete blocks fail conformance (T4.3) and the CI (T1.5).

## 8. Deliberate differentiation

Beyond not copying, we make ourselves **different on purpose**: token names (`--fkc-*`), classes (`fkc-*`), attributes (`data-fkc-*`), DOM structure and public API are ours (file 00, D16). Functional ideas and common names (Button, Dialog) are not protectable; the concrete expression is — and that one is entirely ours.

## 9. Review checklist (goes into the PR template)

- [ ] Spec created/approved before the code (commits in that order)
- [ ] Functional analysis recorded (capabilities, alternatives, our proposal)
- [ ] Sources consulted are listed and all allowed
- [ ] `provenance` block complete (authors, date, declaration, references)
- [ ] AI code marked and reviewed
- [ ] Snippet scanning green
- [ ] No name/structure inherited from another library (visual DOM review)
- [ ] If applicable: specifier ≠ implementer recorded
