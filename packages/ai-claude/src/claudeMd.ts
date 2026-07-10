import { effectivePolicies, type EmitContext } from "@lockstep/core";

/**
 * Root CLAUDE.md (§7.2) — always-loaded project memory. Canonical commands,
 * conventions, module boundaries, the "how to work here" loop, and a hard
 * secret-safety clause (§7.7). Everything derives from the resolved config so
 * it can't drift from the CI gates.
 */
export function renderClaudeMd(ctx: EmitContext): string {
  const { config } = ctx;
  const policies = effectivePolicies(config);
  const appName = config.name ?? "this app";

  const policyLines = policies
    .map((p) => `- **${p.id}** (${p.severity}): ${p.statement}`)
    .join("\n");

  return `# ${appName} — project memory for Claude Code

> generated-by: lockstep — kept in lockstep with CI gates via \`lockstep ai claude\`.
> Edit \`fe.config.ts\` and re-run \`lockstep ai claude\` rather than editing this file by hand.

## What this is
A ${config.framework} frontend${
    config.monorepo.tool !== "none" ? ` in a ${config.monorepo.tool} monorepo` : ""
  }. Standards, CI gates, and these guardrails all derive from one policy set
(\`fe.config.ts\`), so anything the pipeline rejects, you should never write.

## Canonical commands
Always use these — never guess:

- \`lockstep check\` — run every local gate (lint, types, unit tests, size, a11y, secrets). **Run this before proposing any diff.**
- \`pnpm dev\` — start the dev server.
- \`pnpm test\` — unit tests (Vitest + Testing Library).
- \`lockstep g component <Name> [feature]\` — scaffold a component (source + test + story). **Prefer generators over hand-rolling.**
- \`lockstep doctor\` — audit the repo against standards.

## How to work here
1. Prefer \`lockstep g\` generators; they emit code that already passes the gates.
2. Run \`lockstep check\` and make it green **before** you report a task done.
3. Respect module boundaries and the policy rules below — CI enforces them.

## Conventions & policy (enforced by ESLint + CI)
${policyLines}

## TypeScript & testing
- TypeScript is **${config.standards.typescript}**; no \`any\` escape hatches without justification.
- Coverage thresholds: statements ≥ ${config.standards.coverage.statements}%, branches ≥ ${config.standards.coverage.branches}%.
- Components get a colocated \`*.test.tsx\` (Testing Library) and \`*.stories.tsx\`.

## Secret safety (non-negotiable)
Never read, print, echo, or paste the contents of \`.env*\`, \`*.pem\`, key, or
credential files. Reference secrets by variable name only
(e.g. \`process.env.SENTRY_AUTH_TOKEN\`). If a secret value appears in context,
stop and redact it as \`<REDACTED>\`. Generated code uses env-var names, never
inlined values. A PreToolUse hook enforces this deterministically.
`;
}
