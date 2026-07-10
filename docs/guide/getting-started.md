# Getting Started

## Prerequisites

- **Node.js ≥ 20**
- **pnpm** (recommended). Enable it with `corepack enable`.

## Create a project

The fastest way is the create command:

::: code-group

```bash [npm]
npm create lockstep@latest my-app
```

```bash [pnpm]
pnpm create lockstep my-app
```

```bash [yarn]
yarn create lockstep my-app
```

```bash [bun]
bun create lockstep my-app
```

:::

This runs an interactive wizard (framework, AI assistant, CI, deploy target). To
skip the prompts and accept defaults, pass flags:

```bash
npm create lockstep@latest my-app -- --framework vite-react --ai cursor --yes
```

## Install and run the gates

```bash
cd my-app
pnpm install
pnpm dev        # http://localhost:5173
lockstep check      # run every local gate — the same ones CI runs
```

`lockstep check` runs, in order: a secret scan, type-check, lint, and unit tests.
Green locally means green in the pipeline.

## What was generated

| Surface | Highlights |
| --- | --- |
| **Scaffold** | typed env (Zod), typed API client, colocated test + story, workspace + turbo config |
| **CI/CD** | `quality-gates` → `pull-request` / `release` → **OIDC** `deploy`, PR previews, gitleaks + SBOM |
| **AI** | `CLAUDE.md` + `.claude/` (skills, subagents, hooks) — or `.cursor/rules/*.mdc` |
| **Governance** | `CONTRIBUTING.md` (from policies), `SECURITY.md`, `CODEOWNERS`, `.env.example` |

All of it derives from [`fe.config.ts`](/reference/config).

## Everyday commands

```bash
lockstep doctor                          # audit → 0–100 scorecard + fixes
lockstep g component UserCard billing    # scaffold source + test + story
lockstep add prettier changesets         # apply capability modifiers
lockstep ai cursor                       # (re)emit Cursor rules from the policy set
lockstep upgrade                         # re-emit managed artifacts; protects your edits
```

See the full [CLI reference](/reference/cli) and [Core Concepts](/guide/concepts).

## Add Lockstep to an existing repo

Lockstep is incremental. In an existing repo you can adopt pieces:

```bash
lockstep add eslint prettier   # policy-driven lint + formatting
lockstep ci github             # emit CI workflows
lockstep ai claude             # emit AI guardrails
lockstep doctor                # see what else is missing
```
