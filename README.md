# ForgeKC — Forge Kit Components

Design system with **one look and three implementations** (React, then Angular, then Blazor), written from scratch: no runtime dependencies, clean-room, one provider for the configuration.

> Status: under development. Documentation lives on the site (`apps/site`).

## Getting started

| Document  | Content  |
| --- | --- |
| [`legal/clean-room.md`](legal/clean-room.md) | Code provenance rules — required to contribute |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | License, clean-room rules, PR checklist |

## Repository

```
packages/tokens    @forgekc/tokens — DTCG tokens → CSS vars and TS constants
packages/styles    @forgekc/styles — layered CSS (reset, tokens, base, themes, components)
packages/behaviors @forgekc/behaviors — framework-free DOM controllers (positioner, focus, menus…)
packages/core      @forgekc/core — original icons, the Gregorian date kit and the shortcut engine
packages/react     @forgekc/react — the React Level A components
apps/demo-next     Next.js 16 demo (App Router, SPA) with /showcase, the /workspace app and the front screens
apps/site          Product site: English + Português (Angola); fr/es deferred (T1.12)
dotnet             xUnit runner for the shared date vectors (T1.10)
legal/             License policy, clean-room and tools
e2e/               Playwright: SPA, keyboard, axe and the site locales
```

## Commands

```bash
pnpm install      # dependencies (pnpm 12, Node 24+)
pnpm build        # turbo build: tokens → styles → packages → apps
pnpm test         # turbo unit tests (executable specs)
pnpm test:e2e     # builds both Next apps, then Playwright (SPA, keyboard, axe)
pnpm test:dotnet  # xUnit date vectors
pnpm check:budget # gzip budgets: DataTable (50 KB), the charts entry (12 KB) and the planning entry (30 KB), the diagrams entry (16 KB) and the flow-editor entry (22 KB)
pnpm storybook    # component catalogue at http://localhost:6006
pnpm audit:stories# axe over every built story (run build-storybook first)
pnpm dev          # builds the packages, starts the demo at http://localhost:3000
pnpm dev:site     # builds the packages, starts the official site at http://localhost:3200
```

Open **http://localhost:3000** and try `/login`, `/workspace`, `/workspace/tasks`,
`/showcase`, `/error`. The official landing + documentation runs at
**http://localhost:3200** (`/`, `/docs`, `/pt-AO`).

## Storybook — what it is for

Storybook is a **development-only component catalogue**, not part of the runtime
and not shipped in the packages. `pnpm storybook` opens every public component
with its variants, sizes and states in isolation, which is faster than wiring a
new state into the demo app. The a11y addon and `pnpm audit:stories` run axe over
every built story (WCAG 2.2 AA), and `pnpm build-storybook` produces the static
catalogue used in CI. Think of it as the visual/state test bench; the component
showcase is `apps/demo-next/showcase` and the G4 internal app (shell, sidebar,
split panes, DataTable and shortcuts together) is `apps/demo-next/workspace`.
The ready-made screens and the admin starter are on the site under Templates and ship in `@forgekc/cli`.

## Non-negotiable principles

1. **From scratch:** no code from other UI libraries (clean-room, `legal/clean-room.md`).
2. **Zero runtime dependencies** in the published packages.
3. **SPA by principle:** client-side navigation, components without `window.location`, `asChild` for the app's router .
4. **Client is not security:** the server always revalidates.
5. **Spec before code:** the component specs (`spec/`) and the tests that execute them come first.
