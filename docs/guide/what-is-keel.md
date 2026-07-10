# What is Lockstep?

Lockstep is an **enterprise frontend-lifecycle CLI**. It scaffolds, standardizes, and
governs the whole life of a frontend codebase — from `create` to `check` to
`deploy` — from a single policy definition.

## The problem

Most teams assemble their frontend standards from a pile of disconnected config:
ESLint here, a CI workflow there, a `CONTRIBUTING.md` that slowly goes stale, and
— increasingly — an AI assistant with its own idea of "the rules." These drift.
The AI writes code that lint rejects. CI enforces something the docs never
mention. Onboarding means learning five sources of truth that disagree.

## The idea

Lockstep makes **one** definition the source of truth: [`fe.config.ts`](/reference/config).

```
                    fe.config.ts  (the one definition)
                              │
        ┌──────────────┬──────┴───────┬──────────────────┐
        ▼              ▼              ▼                   ▼
   ESLint rules /   CI quality     AI guardrails      CONTRIBUTING /
   coverage /        gates          (CLAUDE.md /       SECURITY
   bundle budgets   (block merge)   .cursor rules)     (human-readable)
```

A policy authored once — say `no-fetch-in-components` — is emitted as:

- a **real, failing ESLint rule** in the generated `eslint.config.js`,
- a **CI gate** that blocks the merge,
- a line in **`CLAUDE.md`** and a **`.cursor/rules/*.mdc`** file so the AI won't write it,
- a bullet in **`CONTRIBUTING.md`** for humans.

Change the policy in one place and everything downstream moves with it. The AI's
guardrails and the pipeline's gates **cannot** diverge — that's the whole point.

## What you get

- A runnable **Vite + React 19 + Turborepo** monorepo scaffold.
- **CI/CD**: reusable quality-gates → PR/release workflows → OIDC deploy, PR previews, a gitleaks gate, and a CycloneDX SBOM.
- **AI config**: Claude Code (`CLAUDE.md`, skills, subagents, hooks) or Cursor (`.cursor/rules/*.mdc`).
- **Capabilities** on demand: ESLint (from policies), Prettier, Changesets, Lefthook.
- **Governed upgrades** via a change ledger that protects your edits.

Next: [Getting Started](/guide/getting-started).
