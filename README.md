# Lockstep — Enterprise Frontend Lifecycle CLI

> An opinionated-but-configurable CLI that scaffolds, standardizes, and governs
> the entire frontend lifecycle — and keeps the AI assistant's guardrails in
> lockstep with the pipeline's quality gates.

**The differentiator:** one policy definition (`fe.config.ts`) drives CI gates
**and** AI guardrails, so the assistant can't write code the pipeline then
rejects.

This repo is the **v0.1 MVP**. It's a working pnpm + Turborepo monorepo.

## Try it

```bash
pnpm install
pnpm build

# Scaffold a full app (interactive)
node packages/cli/dist/index.js create acme-portal

# ...or non-interactively
node packages/cli/dist/index.js create acme-portal --yes

# In a scaffolded repo:
lockstep doctor          # audit → 0–100 scorecard
lockstep check           # run every local gate (same as CI)
lockstep g component UserCard billing   # scaffold source + test + story
lockstep add eslint prettier changesets # apply capability modifiers
lockstep upgrade         # re-emit managed artifacts; protects your edits
lockstep release         # release preflight (publishing runs in CI)
lockstep ai claude       # (re)emit CLAUDE.md, skills, subagents, hooks
lockstep ci github       # (re)emit OIDC CI workflows
```

## What `lockstep create` generates

A runnable Vite + React 19 + Turborepo monorepo, plus:

| Surface | Files |
|---|---|
| **Scaffold** | typed env (Zod), typed API client, colocated test + story, workspace + turbo config |
| **Governance** | `CONTRIBUTING.md` (from policies), `SECURITY.md`, `CODEOWNERS`, `.env.example` |
| **CI/CD** | reusable `quality-gates` → `pull-request` / `release` → **OIDC** `deploy`, PR previews, gitleaks gate |
| **AI (Claude Code)** | `CLAUDE.md`, 7 skills, 5 subagents, 3 slash commands, `settings.json` hooks |

Every artifact carries a `generated-by: lockstep@x.y.z` header and derives from the
**same** resolved `fe.config.ts` — the §6 single source of truth.

## Packages

| Package | Role |
|---|---|
| [`@lockstep/core`](packages/core) | `defineConfig`, Zod schema, config resolution, policy set, change-manifest engine |
| [`@lockstep/blueprints`](packages/blueprints) | Vite+React+Turbo scaffold + governance emitter |
| [`@lockstep/capabilities`](packages/capabilities) | `lockstep add` modifiers — ESLint (from policies), Prettier, Changesets, Lefthook |
| [`@lockstep/ai-claude`](packages/ai-claude) | Claude Code emitter (CLAUDE.md / skills / subagents / commands / hooks) |
| [`@lockstep/ci-github`](packages/ci-github) | GitHub Actions emitter (reusable workflows + OIDC deploy) |
| [`@lockstep/cli`](packages/cli) | `lockstep` binary — commander + @clack/prompts |

## The single source of truth

```
                    fe.config.ts  (the one definition)
                              │
        ┌──────────────┬──────┴───────┬──────────────────┐
        ▼              ▼              ▼                   ▼
   tsconfig /       CI quality     .claude/ skills   CONTRIBUTING.md
   coverage /        gates          + subagents       (human-readable)
   budgets         (block merge)   (AI guardrails)
```

A policy authored once in `@lockstep/core`'s `DEFAULT_POLICIES` (e.g.
`no-fetch-in-components`) is emitted to CLAUDE.md, the subagents' security skill,
CONTRIBUTING.md, **and a real ESLint rule** in the generated `eslint.config.js`.
Both `no-fetch-in-components` and `respect-module-boundaries` are verified to
fire as failing lint errors on violating code while passing on the scaffold.

## Safe upgrades (`lockstep upgrade`)

Lockstep keeps a **change ledger** (`.lockstep/ledger.json`) recording a content hash for
every file it owns. `lockstep upgrade` re-emits managed artifacts (CI workflows,
`.claude/*`, governance docs, policy-derived ESLint) with the current version and
config, then classifies each file against the ledger:

| Ownership | Meaning | Action |
|---|---|---|
| **managed-clean** | Lockstep-owned, unmodified since generated | refreshed |
| **managed-drift** | Lockstep-owned but hand-edited | protected (skipped unless `--force`) |
| **conflict** | your own file at a managed path (or no ledger) | protected |
| **new** | a managed artifact this version introduces | added |
| **merge** | `package.json` — deep-merged, never clobbered | applied always |

So changing one line in `fe.config.ts` (say coverage `80 → 90`) and running
`lockstep upgrade` propagates it to the CI workflow, `CLAUDE.md`, and the write-tests
skill together — while your edits to any of them are preserved.

## Security guarantees (§11)

- **OIDC by default** — deploy workflows use federated short-lived creds, never
  `AWS_ACCESS_KEY_ID` secrets.
- **Secret-safe** — `lockstep check` runs an in-process secret scan (real gate,
  exit 1 on a hit); the emitted `PreToolUse` hook (`lockstep guard-secret-read`)
  deterministically blocks the AI from reading `.env`/keys.
- **`.env` never committed** — only `.env.example` (names, no values) is tracked.

## Decisions taken (spec §14)

Built with the spec's recommended defaults: **Turborepo**, **Vitest**,
**Changesets**, **OIDC** deploy, and a **commander + clack + lightweight loader**
(not oclif). Framework/CI/deploy remain pluggable via config.

## Status vs. roadmap

Implemented (v0.1 + v0.2): `create · check · doctor · generate component ·
add · upgrade · release · ai claude · ai cursor · ci github`, the OIDC
S3+CloudFront pipeline, the full Claude Code setup, the **Cursor adapter**
(`.cursor/rules/*.mdc` derived from the same policy set), **policy-driven ESLint
+ Prettier generation**, **Changesets release wiring**, and **ledger-backed safe
upgrades**.

Not yet: multi-provider CI and SBOM gate wiring (v0.3), and preset publishing (v0.4).

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for dev setup,
the changeset flow, and conventions, and our [Code of Conduct](CODE_OF_CONDUCT.md).
To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

[Apache License 2.0](LICENSE) © nitingpt000. See [NOTICE](NOTICE) for attribution.
