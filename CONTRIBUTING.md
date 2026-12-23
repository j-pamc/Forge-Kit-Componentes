# Contributing to ForgeKC

Thank you for wanting to contribute. This project is a design system written **from scratch** — our main guarantee is code provenance, so the rules below are not bureaucracy: they are the product.

## 1. License

- Project license: **MIT** (`LICENSE`).
- By opening a pull request you agree that your contribution is licensed under the MIT and declare that you have the right to submit it. There is no CLA and no sign-off line.

## 2. Code provenance rules (clean-room)

Before writing code, read `legal/clean-room.md`. The summary that gets a PR rejected:

1. **Never** copy, paste or paraphrase code/CSS/tests from other design systems or component libraries (Radix, React Aria, Base UI, Material, PrimeNG, Bootstrap, etc.).
2. Specification **before** code: first `spec/components/<Name>.md` (or `spec/primitives/<name>.md`), from public sources (W3C APG, WCAG, WHATWG, MDN).
3. For the difficult components (Combobox, DatePicker, grid-mode DataTable, Menus, Tree, DnD, Positioner, VirtualWindow): the implementer works only from the approved spec.
4. Every change is reviewed line by line; never paste third-party code into a prompt, an issue or a commit.

## 3. PR checklist

- [ ] Spec created/approved before the code (commits in that order)
- [ ] Complete `provenance` block in the `component.json`/spec (authors, date, declaration, references)
- [ ] Definition of Done: tests, accessibility checks and size budgets pass
- [ ] `pnpm test`, `pnpm lint` and `pnpm check:generated` pass, and the snippet scan in CI has no findings
- [ ] Zero new runtime dependencies (CI T1.4)
- [ ] Tests: unit, keyboard, ARIA/axe, shared E2E
- [ ] No loose strings, only tokens and CSS logical properties (lint)

## 4. Structure and conventions

- Architecture, props vocabulary and tokens: the documentation on the site (`apps/site`)
- Component specs: `spec/`

## 5. Structural changes

Open an issue before the code when a change touches browser baselines, dependencies, the spec format or a public contract. Say what changes, what it costs and which alternatives you rejected.

## 6. Commits

Short, scoped, imperative message: `feat(data-table): grid mode with keyboard`, `fix(dialog): focus return`, `docs(tokens): RTL`. Changesets for anything public (`pnpm changeset`).
