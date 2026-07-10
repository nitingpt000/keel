---
"@keel/blueprints": patch
"@keel/cli": patch
---

Make the scaffolded project's `check` script self-contained
(`pnpm run lint && pnpm run typecheck && pnpm run test`) and point next-steps at
`pnpm check`. Previously the generated `check` ran `keel check` and the README
told users to run `keel check`, but `npm create keel` projects don't get a `keel`
binary, so it failed with `command not found` right after install. Installing the
Keel CLI globally still unlocks the full `keel check`/`doctor`/generators.
