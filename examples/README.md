# Examples

These examples are **generated fresh and gate-tested in CI** on every push
(see [`.github/workflows/examples.yml`](../.github/workflows/examples.yml)), so
they can never drift from what `keel create` actually produces. Each one is
scaffolded, installed, and put through the full gate suite — `build`, `lint`,
`typecheck`, and `test` — exactly as a real consumer would run them.

Generated app trees aren't committed (they're large and derivable); the
interesting, stable part is the **input config**. Generate any example yourself:

## `vite-react-claude`

A Vite + React monorepo with **Claude Code** guardrails (`CLAUDE.md`, skills,
subagents, hooks).

```bash
npm create keel@latest my-app -- --ai claude --yes
```

```ts
// fe.config.ts
import { defineConfig } from "@keel/core";

export default defineConfig({
  name: "vite-react-claude",
  framework: "vite-react",
  monorepo: { tool: "turbo" },
  standards: { coverage: { statements: 80, branches: 75 }, bundleBudget: { "apps/web": "180kb" } },
  ci: { provider: "github" },
  deploy: { target: "s3-cloudfront", auth: "oidc" },
  ai: { assistant: "claude" },
  security: { secretScan: "gitleaks", sbom: "cyclonedx" },
});
```

Produces `.claude/` (skills, subagents, hooks) + `CLAUDE.md`, all derived from the
policy set.

## `vite-react-cursor`

The same scaffold with **Cursor** guardrails (`.cursor/rules/*.mdc`) instead.

```bash
npm create keel@latest my-app -- --ai cursor --yes
```

Only `ai.assistant` differs:

```ts
  ai: { assistant: "cursor" },
```

Produces `.cursor/rules/` (`project-standards.mdc`, `secret-safety.mdc`,
`secure-coding.mdc`, and one scoped `policy-<id>.mdc` per policy) — each mirroring
the ESLint rule and CI gate the same policy generates.

## What every example proves

- `keel create` output **installs cleanly** with the portable
  `onlyBuiltDependencies` allowlist (esbuild + unrs-resolver).
- The generated `eslint.config.js` enforces the policy set — `no-fetch-in-components`
  and `respect-module-boundaries` fire as real lint errors.
- The colocated tests pass and coverage thresholds hold.
- `pnpm build` type-checks and bundles without polluting `src/`.

See the [docs](https://nitingpt000.github.io/keel/) for the full walkthrough.
