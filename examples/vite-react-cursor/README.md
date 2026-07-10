# vite-react-cursor

Scaffolded by [Lockstep](https://example.com/lockstep). Standards, CI gates, and the AI
assistant's guardrails all derive from `fe.config.ts`.

## Quick start
```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm check      # run the local gates (lint, types, tests)
```

Install the Lockstep CLI (`npm i -g lockstep`) for the full workflow — `lockstep check`
(adds secret scanning), `lockstep doctor`, `lockstep g component`, and `lockstep upgrade`.

## What's wired
- **App:** vite-react (bundle budget 180kb).
- **CI:** github — quality gates + oidc deploy.
- **AI:** cursor guardrails in `.cursor/rules/`.
- **Security:** secret scanning (gitleaks), `.env` git-ignored.
