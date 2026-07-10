# CI & security gates

```bash
lockstep ci github
```

emits a reusable-workflow chain under `.github/workflows/`, all parameterized by
`fe.config.ts`.

## The workflow chain

- **`quality-gates.yml`** — the reusable job called by PRs and releases: install,
  then lint · type-check · test · build (affected-only if configured), a
  **gitleaks** secret scan, and a **CycloneDX SBOM** step.
- **`pull-request.yml`** — runs quality-gates on every PR; optionally deploys a
  **PR preview** environment.
- **`release.yml`** — runs quality-gates, then versions & publishes (Changesets),
  then deploys production.
- **`deploy.yml`** — the OIDC deploy job (see below).

The coverage thresholds baked into the gate match the ones in `CLAUDE.md` — both
come from `standards.coverage`.

## Secret safety

Secrets are a first-class concern:

- **`lockstep check`** runs an in-process secret scan (a real gate — exit 1 on a hit).
- The CI **gitleaks** gate blocks merges on leaked credentials.
- The emitted Claude **`PreToolUse` hook** (`lockstep guard-secret-read`)
  deterministically blocks the assistant from reading `.env`/key files.
- Only **`.env.example`** (names, no values) is tracked; `.env` is git-ignored.
- The `no-secret-values-in-code` policy makes hardcoded secrets a lint error.

## Supply-chain SBOM

When `security.sbom` is `cyclonedx` (the default), quality-gates generates a
CycloneDX SBOM from the pnpm lockfile via `cdxgen` and uploads it as a build
artifact. The generator is provider-neutral, so it ports to other CI providers.

## OIDC deploys, no static keys

With `deploy.auth: "oidc"` (the default), the deploy workflow uses federated,
short-lived credentials via `aws-actions/configure-aws-credentials` — there is no
`AWS_ACCESS_KEY_ID` secret. Environment promotion (dev → staging → prod) runs
through the manual approval gate. If you explicitly request `static-keys`, Lockstep
still emits a working path but with a loud warning.

## Auditing

```bash
lockstep doctor
```

scores the repo 0–100 across dimensions (standards, security, CI, AI readiness,
governance, performance) and prints the concrete fix for each gap.
