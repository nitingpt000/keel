# Security Policy

## Supported versions

Lockstep is pre-1.0 and under active development. Security fixes are applied to the
latest released minor version. Until 1.0, only the most recent release line is
supported.

| Version | Supported |
| --- | --- |
| latest `0.x` | ✅ |
| older `0.x` | ❌ |

## Reporting a vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, use GitHub's private vulnerability reporting:

1. Go to the [Security tab](https://github.com/nitingpt000/lockstep/security) of the repository.
2. Click **"Report a vulnerability"** and provide details.

Please include:

- A description of the vulnerability and its impact.
- Steps to reproduce (a minimal repro or affected command/config helps).
- Affected version(s) and environment.

You can expect an initial acknowledgement within **72 hours**. We'll work with you
on a fix and coordinate disclosure once a patch is available.

## Scope

Lockstep generates configuration and scaffolding (CI workflows, lint rules, AI
guardrails, deploy pipelines). Security-relevant reports include, but are not
limited to:

- Generated output that leaks secrets or weakens a security gate.
- Command execution or path-traversal issues in the CLI.
- Supply-chain concerns in Lockstep's own dependencies.

Lockstep treats hardcoded secrets, missing secret-scanning gates, and non-OIDC deploy
credentials as first-class problems — reports that undermine those guarantees are
especially welcome.
