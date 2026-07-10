# Examples

Browse real, working output of `lockstep create`. Each example is committed in full
(source only — build artifacts and the local `.lockstep/` ledger are gitignored) and
is **verified in CI two ways** (see [`.github/workflows/examples.yml`](../.github/workflows/examples.yml)):

1. **gate** — each example is installed and run through its full gate suite
   (`build` · `lint` · `typecheck` · `test`), exactly as a consumer would.
2. **drift** — the examples are regenerated from the current CLI and compared;
   any divergence fails CI, so these snapshots can never fall out of sync with the
   scaffold.

## The examples

| Example | AI adapter | Create command |
| --- | --- | --- |
| [`vite-react-claude`](./vite-react-claude) | Claude Code (`CLAUDE.md` + `.claude/`) | `npm create lockstep@latest my-app -- --ai claude` |
| [`vite-react-cursor`](./vite-react-cursor) | Cursor (`.cursor/rules/*.mdc`) | `npm create lockstep@latest my-app -- --ai cursor` |

Both are the same Vite + React 19 + Turborepo monorepo; only `ai.assistant` in
`fe.config.ts` differs. Each ships:

- a typed env (Zod) and typed API client,
- a policy-driven `eslint.config.js` (`no-fetch-in-components`,
  `respect-module-boundaries` fire as real errors),
- the reusable CI workflow chain (quality gates → PR/release → OIDC deploy) with a
  gitleaks gate and a CycloneDX SBOM,
- the AI guardrails for the selected adapter — all derived from `fe.config.ts`.

## Regenerating

The examples are generated, never hand-edited. After changing the scaffold:

```bash
pnpm build
bash scripts/gen-examples.sh
git add examples/ && git commit
```

CI's **drift** check enforces that this was done.
