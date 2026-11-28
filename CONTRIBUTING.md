# Contributing to ForgeKC

Thank you for wanting to contribute. This project is a design system written **from scratch** — our main guarantee is code provenance, so the rules below are not bureaucracy: they are the product.

## 1. License and DCO (T0.2)

- Project license: **MIT** (`LICENSE`).
- Contributions under the **Developer Certificate of Origin (DCO)** — no CLA.

Every commit must carry the *sign-off*:

```bash
git commit -s
# adds: Signed-off-by: Name <email@example.com>
```

By signing, the contributor declares that they have the right to license the code under the MIT. PRs without `Signed-off-by` fail in CI (hook or GitHub Action). Re-enable the sign-off after an amend: `git commit --amend -s`.

### Developer Certificate of Origin v1.1 (full text)

> By making a contribution to this project, I certify that:
>
> (a) The contribution was created in whole or in part by me and I have the right to submit it under the open source license indicated in the file; or
>
> (b) The contribution is based upon previous work that, to the best of my knowledge, is covered under an appropriate open source license and I have the right under that license to submit that work with modifications, whether created in whole or in part by me, under the same open source license (unless I am permitted to submit under a different license), as indicated in the file; or
>
> (c) The contribution was provided directly to me by some other person who certified (a), (b) or (c) and I have not modified it.
>
> (d) I understand and agree that this project and the contribution are public and that a record of the contribution (including all personal information I submit with it, including my sign-off) is maintained indefinitely and may be redistributed consistent with this project or the open source license(s) involved.

## 2. Code provenance rules (clean-room)

Before writing code, read `legal/clean-room.md`. The summary that gets a PR rejected:

1. **Never** copy, paste or paraphrase code/CSS/tests from other design systems or component libraries (Radix, React Aria, Base UI, Material, PrimeNG, Bootstrap, etc.).
2. Specification **before** code: first `spec/components/<Name>.md` (or `spec/primitives/<name>.md`), from public sources (W3C APG, WCAG, WHATWG, MDN).
3. For the difficult components (Combobox, DatePicker, grid-mode DataTable, Menus, Tree, DnD, Positioner, VirtualWindow): the implementer works only from the approved spec.
4. AI-generated code: record it in provenance (`assistedBy`), review line by line, never paste third-party code into the prompt.

## 3. PR checklist

- [ ] `Signed-off-by` present (DCO)
- [ ] Spec created/approved before the code (commits in that order)
- [ ] Complete `provenance` block in the `component.json`/spec (authors, date, declaration, references)
- [ ] Definition of Done: tests, accessibility checks and size budgets pass
- [ ] Green conformance (`forgekc doctor --components`) and snippet scan with no findings
- [ ] Zero new runtime dependencies (CI T1.4)
- [ ] Tests: unit, keyboard, ARIA/axe, shared E2E
- [ ] No loose strings, only tokens and CSS logical properties (lint)

## 4. Structure and conventions

- Architecture, props vocabulary and tokens: the documentation on the site (`apps/site`)
- Component specs: `spec/`

## 5. Architecture decisions (ADRs)

Structural changes (baselines, dependencies, spec format, public contracts) go through an ADR (a short decision record), in the format:

```
# ADR-NNNN · Title
- Status: Proposed | Approved | Rejected | Superseded
- Date
## Decision · Consequences · Rejected alternatives · Related
```

## 6. Commits

Short, scoped, imperative message: `feat(data-table): grid mode with keyboard`, `fix(dialog): focus return`, `docs(tokens): RTL`. Changesets for anything public (`pnpm changeset`).
