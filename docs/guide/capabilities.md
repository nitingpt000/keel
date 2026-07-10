# Capabilities (`lockstep add`)

Capabilities are opt-in modifiers that wire a tool into your repo, configured
from your policy set. They patch `package.json` non-destructively (deep JSON
merge) so they never clobber your existing config.

```bash
lockstep add eslint prettier changesets lefthook
```

`lockstep create` applies ESLint, Prettier, and Changesets by default.

## Available capabilities

### `eslint`

Generates a flat `eslint.config.js` **derived from your policies**. This is the
core payoff: `no-fetch-in-components` and `respect-module-boundaries` become real,
failing lint rules (verified to fire on violations while the clean scaffold
passes). Adds the lint script and required plugins.

### `prettier`

Adds a `.prettierrc.json` and format scripts. `format:check` is intentionally not
a blocking gate — freshly created repos run `pnpm format` once after install.

### `changesets`

Wires [Changesets](https://github.com/changesets/changesets) for versioning and
publishing: `.changeset/config.json` and the `changeset` / `version` / `release`
scripts. Publishing runs in CI, never from a local machine.

### `lefthook`

Adds a `lefthook.yml` git-hooks manager config so gates can run on commit/push.

## How it stays safe

Every capability writes through the [change manifest](/guide/concepts#the-change-manifest)
and records its files in the [ledger](/guide/upgrades). Running `lockstep upgrade`
later re-emits the config for capabilities you already have, while protecting any
file you've hand-edited. Use `--dry-run` on any `lockstep add` to preview first.
