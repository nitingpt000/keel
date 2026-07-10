# Security Policy

## Reporting a vulnerability
Please report security issues privately to the maintainers rather than opening a
public issue.

## Guarantees baked into this repo
- **Secrets never committed.** `.env` is git-ignored; only `.env.example` (with
  variable *names*, no values) is tracked. A secret-scanning gate (gitleaks)
  blocks merges that introduce credentials.
- **Deploy auth: oidc.** CI federates short-lived credentials via OIDC — no long-lived cloud keys exist.
- **Supply chain.** A CycloneDX SBOM is produced in CI; lockfile audits run on every build.
