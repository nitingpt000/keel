# Changesets

This folder is managed by [Changesets](https://github.com/changesets/changesets).
Every user-facing change should include a changeset describing it and the semver
bump it warrants.

To add one:

```bash
pnpm changeset
```

Pick the affected `@lockstep/*` packages and a bump (patch / minor / major), then
write a short summary. The changeset file is committed alongside your PR. On
merge to `main`, the release workflow opens a "Version Packages" PR that applies
the bumps and updates changelogs; merging that PR publishes to npm.
