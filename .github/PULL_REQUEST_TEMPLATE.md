## What and why

<!-- What changes, why, and which task/spec it closes. -->

## Definition of Done (per-component checklist a–j)

- [ ] **Spec first** — `spec/components/<Name>.md` (or `spec/primitives/<Name>.md`) approved before the code, built only from the allowed sources
- [ ] **Contract** — `component.json` complete (parts, tokens, data attributes, texts, provenance)
- [ ] **Layered CSS** — `@layer fkc.components`, tokens only (no literal colours), logical properties
- [ ] **On the primitives** — behaviour composes P1–P15 instead of re-implementing it
- [ ] **Tests** — unit + keyboard + ARIA; the section 6 test plan is fully covered
- [ ] **Story** — variants and states in `*.stories.tsx`
- [ ] **E2E** — shared flows updated when UI behaviour changes (`e2e/`)
- [ ] **Conformance** — tokens/parts/data attributes/texts green (`conformance.test.ts`)
- [ ] **Props conventions** — props vocabulary green (`props-conventions.test.ts`)
- [ ] **A11y** — axe WCAG 2.2 AA clean on the pages that render it
- [ ] **Provenance** — authors, date, references and `assistedBy` recorded; no third-party code
- [ ] **Texts** — every user-facing string is a `spec/messages.en.json` key (no loose copy)

## Verification

- [ ] `pnpm build` · `pnpm typecheck` · `pnpm test` · `pnpm lint` · `pnpm check:deps` · `pnpm test:e2e`
- [ ] `pnpm build-storybook` when stories changed
- [ ] Bundle impact reviewed against the size budgets

## House rules

- [ ] Commits signed off (`git commit -s`, DCO) with no third-party or tooling mentions in the message
- [ ] No AI-assistant files, caches or build output committed
