<!-- generated-by: lockstep@0.1.0 — edits may be overwritten by `lockstep upgrade` -->

# vite-react-claude — project memory for Claude Code

> generated-by: lockstep — kept in lockstep with CI gates via `lockstep ai claude`.
> Edit `fe.config.ts` and re-run `lockstep ai claude` rather than editing this file by hand.

## What this is
A vite-react frontend in a turbo monorepo. Standards, CI gates, and these guardrails all derive from one policy set
(`fe.config.ts`), so anything the pipeline rejects, you should never write.

## Canonical commands
Always use these — never guess:

- `lockstep check` — run every local gate (lint, types, unit tests, size, a11y, secrets). **Run this before proposing any diff.**
- `pnpm dev` — start the dev server.
- `pnpm test` — unit tests (Vitest + Testing Library).
- `lockstep g component <Name> [feature]` — scaffold a component (source + test + story). **Prefer generators over hand-rolling.**
- `lockstep doctor` — audit the repo against standards.

## How to work here
1. Prefer `lockstep g` generators; they emit code that already passes the gates.
2. Run `lockstep check` and make it green **before** you report a task done.
3. Respect module boundaries and the policy rules below — CI enforces them.

## Conventions & policy (enforced by ESLint + CI)
- **no-fetch-in-components** (error): Never call `fetch` directly in a component — use the typed API client in `src/lib/api`.
- **respect-module-boundaries** (error): Respect module boundaries: `features/*` may not import from `apps/*`, and packages may not import app code.
- **no-secret-values-in-code** (error): Never inline secret values — reference environment variables by name only (e.g. `process.env.SENTRY_AUTH_TOKEN`).
- **colocate-tests-and-stories** (warn): Every component ships with a colocated `*.test.tsx` and `*.stories.tsx`, and is exported from its feature barrel.

## TypeScript & testing
- TypeScript is **strict**; no `any` escape hatches without justification.
- Coverage thresholds: statements ≥ 80%, branches ≥ 75%.
- Components get a colocated `*.test.tsx` (Testing Library) and `*.stories.tsx`.

## Secret safety (non-negotiable)
Never read, print, echo, or paste the contents of `.env*`, `*.pem`, key, or
credential files. Reference secrets by variable name only
(e.g. `process.env.SENTRY_AUTH_TOKEN`). If a secret value appears in context,
stop and redact it as `<REDACTED>`. Generated code uses env-var names, never
inlined values. A PreToolUse hook enforces this deterministically.
