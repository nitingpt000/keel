---
layout: home

hero:
  name: "Lockstep"
  text: "One policy. CI gates and AI guardrails in lockstep."
  tagline: >
    An enterprise frontend-lifecycle CLI. A single fe.config.ts drives your
    pipeline's quality gates and your AI assistant's rules — so the assistant
    can't write code the pipeline then rejects.
  actions:
    - theme: brand
      text: Get Started
      link: /guide/getting-started
    - theme: alt
      text: What is Lockstep?
      link: /guide/what-is-lockstep
    - theme: alt
      text: View on GitHub
      link: https://github.com/nitingpt000/lockstep

features:
  - icon: 🎯
    title: One source of truth
    details: >
      Author a policy once in fe.config.ts. It becomes a real ESLint rule, a CI
      gate, a CLAUDE.md line, and a Cursor rule — they can never drift apart.
  - icon: 🤖
    title: AI guardrails that match CI
    details: >
      Emit Claude Code config (CLAUDE.md, skills, subagents, hooks) or Cursor
      rules (.cursor/rules/*.mdc) derived from the same policy set as the gates.
  - icon: 🚦
    title: Real gates, run locally
    details: >
      lockstep check runs the exact gates CI runs — lint, types, tests, secret scan.
      Green locally means green in the pipeline.
  - icon: 🔒
    title: Secure by default
    details: >
      OIDC deploys (no long-lived cloud keys), a gitleaks secret gate, a
      CycloneDX SBOM, and a hook that blocks the AI from reading .env files.
  - icon: 🧩
    title: Batteries, not lock-in
    details: >
      lockstep add wires ESLint, Prettier, Changesets, and Lefthook from your policy
      set. Framework, CI provider, and deploy target stay pluggable.
  - icon: ♻️
    title: Safe upgrades
    details: >
      A change ledger tracks every file Lockstep owns, so lockstep upgrade refreshes
      managed artifacts while protecting anything you hand-edited.
---

## Scaffold a governed app in one command

```bash
npm create lockstep@latest my-app
cd my-app && pnpm install
lockstep check   # lint · types · tests · secret scan — the same gates as CI
```

Every generated artifact carries a `generated-by: lockstep@x.y.z` header and derives
from the **same** resolved `fe.config.ts` — the single source of truth.
