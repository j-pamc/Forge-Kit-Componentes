# Development tooling — licenses and versions (T0.9)

Status: **done**.
Method: license read **in the manifest published by the tool itself** (`registry.npmjs.org/<pkg>/latest` and `api.nuget.org` registration/catalogEntry), not on aggregators.
Verification date: **2026-11-07** (T1.8 additions — `@storybook/react-vite`, `@storybook/addon-a11y`, `esbuild` — verified **2026-11-08** with the same method). Applicable policy: `legal/licenses-policy.md`.

> Note: the numbers are the `latest` version on the day of verification. **Pinned** versions enter the lockfile when the monorepo is born (T1.1); reconfirm the table on every major upgrade and per release (policy section 4).

## 1. JavaScript ecosystem (npm)

| Tool | Verified version | License (source) | Role | Distributed? | Verdict |
| --- | --- | --- | --- | --- | --- |
| typescript | 7.0.2 | Apache-2.0 | build, types | no | ✅ allowlist |
| vite | 8.3.6 | MIT | bundler / dev server | no | ✅ allowlist |
| vitest | 5.1.0 | MIT | unit tests | no | ✅ allowlist |
| @vitest/coverage-v8 | 5.1.0 | MIT | coverage | no | ✅ allowlist |
| @playwright/test | 1.65.0 | Apache-2.0 | shared E2E | no | ✅ allowlist |
| storybook | 10.6.6 | MIT | stories / internal docs | no | ✅ allowlist |
| @storybook/react-vite | 10.6.6 | MIT | storybook framework (React + Vite) | no | ✅ allowlist |
| @storybook/addon-a11y | 10.6.6 | MIT | a11y checks in the story UI | no | ✅ allowlist (ships axe-core under the same axe condition) |
| esbuild | 0.28.2 | MIT | transitive bundler of vite/storybook plus the T7.12 DataTable budget check | no | ✅ allowlist (transitive); **build script approved** in pnpm-workspace.yaml (allowBuilds) |
| axe-core | 4.14.0 | **MPL-2.0** | a11y in tests | no | ⚠️ conditional: **unmodified**, only in test tooling, never embedded nor distributed in the packages |
| ts-morph | 28.0.0 | MIT | CLI AST (--integrate) | no | ✅ allowlist |
| style-dictionary | 5.8.0 | Apache-2.0 | token generation (alternative: own script, T2.2) | no | ✅ allowlist |
| @changesets/cli | 3.0.3 | MIT | releases / changelog | no | ✅ allowlist |
| turbo | 2.11.10 | MIT | monorepo orchestration | no | ✅ allowlist |
| pnpm | 12.18.0 | MIT | package manager | no | ✅ allowlist |
| @size-limit/preset-small-lib | 14.3.0 | MIT | bundle budgets | no | ✅ allowlist |
| @testing-library/react | 16.3.3 | MIT | component tests | no | ✅ allowlist |
| @testing-library/dom | 10.4.2 | MIT | RTL peer (queries) | no | ✅ allowlist |
| jsdom | 31.0.0 | MIT | DOM in unit tests (vitest environment) | no | ✅ allowlist |
| @axe-core/playwright | 4.14.0 | MPL-2.0 | axe in Playwright E2E | no | ⚠️ conditional: tests only, unmodified (same rule as axe-core) |
| eslint | 10.17.0 | MIT | lint, only the two rules of hooks (`tools/lint`) | no | ✅ allowlist (its transitive `minimatch` 11 and `@isaacs/nonrecursive-glob-match` are BlueOak-1.0.0, not on the list; `minimatch` 10, `glob` and `lru-cache` already were) |
| eslint-plugin-react-hooks | 7.1.1 | MIT | rules of hooks | no | ✅ allowlist |
| @typescript-eslint/parser | 8.77.0 | MIT | TypeScript syntax for eslint | no | ✅ allowlist |
| prettier | 3.9.10 | MIT | formatting | no | ✅ allowlist |
| pagefind | 1.6.0 | MIT | static docs search (T17.3) | no | ✅ allowlist |

## 2. .NET ecosystem (NuGet)

| Tool | Verified version | License (source) | Role | Distributed? | Verdict |
| --- | --- | --- | --- | --- | --- |
| xunit | 2.9.3 | Apache-2.0 | tests | no | ✅ allowlist |
| Microsoft.NET.Test.Sdk | 18.11.0 | MIT | test host (T1.10) | no | allowlist |
| xunit.runner.visualstudio | 4.0.1 | Apache-2.0 | test runner (T1.10) | no | allowlist |
| bunit | 1.40.0 | MIT | Blazor component tests | no | ✅ allowlist |
| Moq | 4.21.0 | BSD-3-Clause | mocks | no | ✅ allowlist |
| coverlet.collector | 10.1.0 | MIT | coverage | no | ✅ allowlist |

## 3. Overall verdict

- **All planned tools meet the allowlist** — none GPL/AGPL/SSPL/BUSL/source-available.
- Only active condition: **axe-core (MPL-2.0)** — rule: install unmodified, use only in test jobs, never import into code that ships in the `@forgekc/*` packages. Compliant with `licenses-policy.md`, section 3.
- **Zero runtime dependencies** continues to be verified separately by CI T1.4 — this table covers tooling only.

## 4. Points to confirm before/during T1.1

| Item | Note |
| --- | --- |
| Playwright browsers | Chromium/Firefox/WebKit binaries downloaded to the CI/dev machines; they are not distributed with our packages. Confirm the terms at install time (T1.9) |
| Transitive licenses | This table covers direct dependencies. `pnpm licenses` / `dotnet list package --include-transitive` in T1.11 gives the full tree; any unexpected one outside the allowlist blocks |
| Snippet scanning tool (T0.5) | **ScanCode Toolkit 32.5.0** — software Apache-2.0, detection data CC-BY-4.0 (dev-only attribution, never shipped); Python 3.14 venv, `pluggy<1.6` required | license/copyright scanning (not a corpus clone matcher); the PoC caught a GPL fixture |
| Lighthouse (T17.6) | Not verified yet; add when the site gate is implemented |
| Renewal | Before every release and on every major upgrade (policy, section 4) |
