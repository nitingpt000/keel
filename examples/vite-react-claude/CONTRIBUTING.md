# Contributing

These conventions are enforced automatically by ESLint + CI, mirrored into the AI
assistant's guardrails, and documented here. All three are generated from
`fe.config.ts` — change a rule once, it propagates everywhere.

## Before you push
Run `lockstep check` locally. CI runs the exact same gates, so a green local check
means a green pipeline.

## The rules
### no-fetch-in-components
Never call `fetch` directly in a component — use the typed API client in `src/lib/api`.

_Why:_ Centralizes error handling, auth, and retries; keeps components testable and free of network concerns.

### respect-module-boundaries
Respect module boundaries: `features/*` may not import from `apps/*`, and packages may not import app code.

_Why:_ Prevents cyclic, un-shippable coupling as the monorepo grows.

### no-secret-values-in-code
Never inline secret values — reference environment variables by name only (e.g. `process.env.SENTRY_AUTH_TOKEN`).

_Why:_ Secrets in source leak through git history, logs, and AI context. OIDC + env vars keep them out.

### colocate-tests-and-stories
Every component ships with a colocated `*.test.tsx` and `*.stories.tsx`, and is exported from its feature barrel.

_Why:_ Keeps coverage and the component catalog in lockstep with the code.

## Commits
Use [Conventional Commits](https://www.conventionalcommits.org/). Releases and
changelogs are generated from commit messages.
