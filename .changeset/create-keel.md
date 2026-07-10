---
"create-lockstep": minor
"@lockstep/cli": minor
---

Add `create-lockstep` so a Lockstep app can be scaffolded with `npm create lockstep@latest my-app` (and the pnpm/yarn/bun equivalents). It forwards straight to `lockstep create`, reusing the same flow and flags.

`@lockstep/cli` now also exposes `buildProgram()` and `run()` as a library export so wrappers like `create-lockstep` reuse the command tree verbatim instead of duplicating it.
