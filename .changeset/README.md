# Changesets

This directory drives the release pipeline. Every user-facing
change to a published package needs a changeset:

```bash
pnpm changeset
```

The five public packages are a **fixed group** (`config.json`): one version for
all of them, so `@forgekc/react` can never require a `@forgekc/core` version
that was not released at the same time. `@forgekc/demo-next` is private and
ignored.

```bash
pnpm changeset status   # what would be released
pnpm version-packages   # consumes the changesets, writes CHANGELOG.md and versions
pnpm release            # publishes (CI only: .github/workflows/release.yml)
```

## Publishing preconditions

- **T0.1 must be closed** (trademark searches) before the first publish.
- `publishConfig.provenance` is already `true` in every package. npm requires a
  `repository` field at publish time; add the confirmed URL to the five
  `package.json` files when the remote is created (the field is intentionally
  not invented while the name check is open).
- The release workflow runs on `v*` tags, checks the tag against the fixed
  group (`scripts/check-release-version.mjs`), builds and publishes with
  `NPM_CONFIG_PROVENANCE=true` and OIDC (`id-token: write`). The `NPM_TOKEN`
  secret is still required for authentication until trusted publishing is
  enabled on npm.
- Do not publish from a workstation: provenance is generated only in CI.
