---
"create-keel": minor
"@keel/cli": minor
---

Add `create-keel` so a Keel app can be scaffolded with `npm create keel@latest my-app` (and the pnpm/yarn/bun equivalents). It forwards straight to `keel create`, reusing the same flow and flags.

`@keel/cli` now also exposes `buildProgram()` and `run()` as a library export so wrappers like `create-keel` reuse the command tree verbatim instead of duplicating it.
