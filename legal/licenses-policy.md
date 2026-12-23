# License policy (T0.3)

Status: **approved by the project owner (2026-11-09)**.
Project: Forge Kit Components (ForgeKC).
Project license: **MIT** (already in `LICENSE`).
Contributions: under the MIT, no CLA and no sign-off for now — documented in `CONTRIBUTING.md` (2026-12-23). A DCO returns when there are outside contributors.

> This is compliance engineering, not legal advice. Legal review (T0.11) precedes the first release.

## 1. One-sentence summary

The published ForgeKC packages have **zero runtime dependencies**; only development tools have dependencies, and only under allowlisted licenses.

## 2. Material classes

| Class | Examples | Rule |
| --- | --- | --- |
| Runtime dependencies of the published packages | Any `dependencies`/`PackageReference` in `@forgekc/*` and `ForgeKC.*` | **Forbidden.** The CI (T1.4) fails if any exist |
| Exception: sanitization adapter | Optional peer, outside the core | Allowed if it is an *optional peer dependency* and never imported by the core; permissive license (MIT/Apache-2.0/BSD) |
| Framework `peerDependencies` | react, react-dom, next, @angular/core... | **Allowed** — defined by the app, not distributed by us (not our runtime) |
| Dev tools (build, tests, lint, docs) | TypeScript, bundler, Vitest, Playwright, Storybook, axe-core, ts-morph, xUnit, bUnit | Only from the allowlist (section 3); pinned versions in lockfiles |
| Dev tools under MPL-2.0 | axe-core (tests only) | Allowed **only** unmodified and not distributed |
| Material delivered to the end user | CLI templates, ejected code, icons, fonts | Nothing from third parties (section 5) |
| Editorial content | Docs texts, examples | Ours; third-party names only descriptive (section 6) |

## 3. License allowlist (dev tools)

Allowed: **MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, 0BSD, CC0-1.0, Unlicense**.
Conditional: **MPL-2.0** — only unmodified, only in non-distributed tooling.
Conditional: **CC-BY-4.0** — only development data that is not distributed (for example `caniuse-lite` and the ScanCode detection data); the attribution stays in the repository.
Forbidden anywhere: **GPL, AGPL, SSPL, BUSL, LGPL, "source-available", commercial, dual-license without a permissive option**.

Additional prohibition: any license that requires distributing the ForgeKC source code, or that imposes heavy attribution on the end user (the required attributions live in `THIRD_PARTY_NOTICES.md`).

## 4. Tool admission process (T0.9)

For each tool, record in `legal/tooling.md`:

| Field | Example |
| --- | --- |
| Name and exact version | vitest@x.y.z |
| License confirmed **at the source** (repo LICENSE or published manifest) | MIT |
| Source link | URL |
| Role | dev, test, CI, docs |
| Distributed to the user? | no |
| Date and owner | ISO 8601 |

Rules:

1. Confirm **at the primary source** (the LICENSE file of the official repository), never only on an aggregator site.
2. License not on the allowlist → do not install; pick an alternative or treat it as an exception with a record and approval.
3. Renewal: revisit the table on every major version bump of any tool and before every release.
4. `forgekc doctor --licenses` shows the end user only what the CLI copied into their project.

## 5. Material that leaves the repo for the user

What the CLI copies (templates, screens, ejected code, component.json) and what the packages ship (CSS, tokens, icons) must be **100% ours**:

- Icons: drawn from scratch (T2.11); tracing, converting or recoloring third-party sets is forbidden.
- Fonts: system by default (D12); optional third-party fonts only in an optional package, with the license included, outside the core.
- Copyright notices: the templates include the ForgeKC notice; since we do not distribute third-party code, there is no third-party `THIRD_PARTY_NOTICES` to add (ideally the file ends up with the note "no third-party material").

## 6. Third-party names

- Migration guides (Bootstrap, PrimeNG): **nominative/descriptive** use, no logos, no phrases like "compatible with" or "approved by", no implied affiliation.
- No performance comparisons with third-party brands on the landing (file 10, L9 and section 3).

## 7. SBOM and notices

- `THIRD_PARTY_NOTICES.md` and SBOM (CycloneDX) generated per release (T1.6). They list only what is distributed — under normal conditions, they will list nothing beyond ForgeKC itself.
- The CI dependency job (T1.4) is the source of truth: what it does not catch does not enter.

## 8. Links

- Clean-room rules: `legal/clean-room.md` (T0.4)
- Tooling table: `legal/tooling.md` (T0.9) — done, 2026-11-07
