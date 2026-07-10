---
"@lockstep/blueprints": patch
"@lockstep/cli": patch
---

Make the scaffolded project's `check` script self-contained
(`pnpm run lint && pnpm run typecheck && pnpm run test`) and point next-steps at
`pnpm check`. Previously the generated `check` ran `lockstep check` and the README
told users to run `lockstep check`, but `npm create lockstep` projects don't get a `lockstep`
binary, so it failed with `command not found` right after install. Installing the
Lockstep CLI globally still unlocks the full `lockstep check`/`doctor`/generators.
