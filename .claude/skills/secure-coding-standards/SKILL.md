---
name: secure-coding-standards
description: >
  This repo's security rules for reviewing and writing code. Use when reviewing
  a diff, touching auth/network/env/user-input code, or before any release.
---
## Rules (mirrors the CI security gate)
1. Never inline secret values; reference env vars by name only. Any hardcoded key, token, password, or connection string is a CRITICAL finding.
2. No SSRF surfaces, injection (SQL/command/template), or unsafe deserialization.
3. Validate all external input at the boundary (Zod schemas on env + API responses).
4. Deploy auth is **oidc** — never introduce long-lived static cloud keys.
5. Secret scanning (gitleaks) is a required CI gate; treat a scan
   failure as blocking.

When you find a secret, reference it as `<REDACTED>` with `file:line` — never echo the value.
