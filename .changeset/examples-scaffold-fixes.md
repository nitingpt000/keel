---
"@lockstep/blueprints": patch
---

Fix two scaffold bugs surfaced by CI-testing generated apps:

- Emit the generated `pnpm-workspace.yaml` build allowlist as pnpm 11's
  `allowBuilds: { esbuild: true, unrs-resolver: true }` instead of the pre-11
  `onlyBuiltDependencies`. The scaffold pins `pnpm@11`, which ignores the old key,
  so native builds were never approved — `pnpm install` would prompt/skip and the
  boundaries lint rule (via `unrs-resolver`) couldn't resolve imports.
- Change the app `build` script from `tsc -b && vite build` to
  `tsc --noEmit && vite build`. The old form emitted compiled `.js` files next to
  sources in `src/`, which then failed lint. Vite/esbuild handles bundling; `tsc`
  should only type-check.
