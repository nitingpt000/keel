---
"@keel/blueprints": patch
---

Fix two scaffold bugs surfaced by CI-testing generated apps:

- Add `unrs-resolver` to the generated `pnpm-workspace.yaml` `onlyBuiltDependencies`
  allowlist. It's the native backend of the TypeScript import resolver used by the
  module-boundaries lint rule; without it, `pnpm install` skips its build and lint
  can't resolve imports.
- Change the app `build` script from `tsc -b && vite build` to
  `tsc --noEmit && vite build`. The old form emitted compiled `.js` files next to
  sources in `src/`, which then failed lint. Vite/esbuild handles bundling; `tsc`
  should only type-check.
