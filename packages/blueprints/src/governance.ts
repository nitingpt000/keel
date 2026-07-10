import { effectivePolicies, type EmitContext } from "@lockstep/core";

/** CONTRIBUTING.md — the human-readable arm of the §6 single source of truth. */
export function renderContributing(ctx: EmitContext): string {
  const policies = effectivePolicies(ctx.config);
  const rules = policies
    .map((p) => `### ${p.id}\n${p.statement}\n\n_Why:_ ${p.rationale || "(project standard)"}\n`)
    .join("\n");
  return `# Contributing

These conventions are enforced automatically by ESLint + CI, mirrored into the AI
assistant's guardrails, and documented here. All three are generated from
\`fe.config.ts\` — change a rule once, it propagates everywhere.

## Before you push
Run \`lockstep check\` locally. CI runs the exact same gates, so a green local check
means a green pipeline.

## The rules
${rules}
## Commits
Use [Conventional Commits](https://www.conventionalcommits.org/). Releases and
changelogs are generated from commit messages.
`;
}

export function renderSecurityMd(ctx: EmitContext): string {
  return `# Security Policy

## Reporting a vulnerability
Please report security issues privately to the maintainers rather than opening a
public issue.

## Guarantees baked into this repo
- **Secrets never committed.** \`.env\` is git-ignored; only \`.env.example\` (with
  variable *names*, no values) is tracked. A secret-scanning gate (${ctx.config.security.secretScan})
  blocks merges that introduce credentials.
- **Deploy auth: ${ctx.config.deploy.auth}.** ${
    ctx.config.deploy.auth === "oidc"
      ? "CI federates short-lived credentials via OIDC — no long-lived cloud keys exist."
      : "Static keys are in use; rotate them regularly and migrate to OIDC when possible."
  }
- **Supply chain.** ${ctx.config.security.sbom === "cyclonedx" ? "A CycloneDX SBOM is produced in CI; " : ""}lockfile audits run on every build.
`;
}

export function renderEnvExample(_ctx: EmitContext): string {
  return `# Copy to .env and fill in. NEVER commit the real .env.
# Only variable NAMES live here — never real secret values.
VITE_API_BASE_URL=https://api.example.com
# Server-side only (never exposed to the client bundle):
# SENTRY_AUTH_TOKEN=
`;
}

export function renderCodeowners(_ctx: EmitContext): string {
  return `# Every change needs a review from the platform team by default.
*       @your-org/platform
/.github/   @your-org/platform
/fe.config.ts   @your-org/platform
`;
}
