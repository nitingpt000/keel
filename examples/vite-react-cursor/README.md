# vite-react-cursor

Scaffolded by [Keel](https://example.com/keel). Standards, CI gates, and the AI
assistant's guardrails all derive from `fe.config.ts`.

## Quick start
```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm check      # run the local gates (lint, types, tests)
```

Install the Keel CLI (`npm i -g keel`) for the full workflow — `keel check`
(adds secret scanning), `keel doctor`, `keel g component`, and `keel upgrade`.

## What's wired
- **App:** vite-react (bundle budget 180kb).
- **CI:** github — quality gates + oidc deploy.
- **AI:** cursor guardrails in `.cursor/rules/`.
- **Security:** secret scanning (gitleaks), `.env` git-ignored.
