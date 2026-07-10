import { effectivePolicies, type EmitContext, type PolicyRule } from "@lockstep/core";

export interface RuleFile {
  /** Path relative to `.cursor/rules/`, e.g. "project-standards.mdc". */
  path: string;
  contents: string;
}

/**
 * Cursor Project Rules (`.cursor/rules/*.mdc`) — Cursor's equivalent of
 * CLAUDE.md + skills (§7, Cursor adapter). Each `.mdc` file carries YAML-ish
 * frontmatter that controls when Cursor injects it:
 *   - `alwaysApply: true`      → always in context (the project-standards + secret rules).
 *   - `globs: <patterns>`      → auto-attached when a matching file is in play (per-policy rules).
 *   - `description:` only      → agent-requested (the secure-coding playbook).
 *
 * Everything derives from the resolved config + policy set, so a Cursor repo's
 * guardrails can't drift from the CI gates — the same single-source-of-truth
 * link (§6) as the Claude emitter, expressed in Cursor's format.
 */
export function renderRules(ctx: EmitContext): RuleFile[] {
  return [
    { path: "project-standards.mdc", contents: renderProjectStandards(ctx) },
    { path: "secret-safety.mdc", contents: renderSecretSafety() },
    { path: "secure-coding.mdc", contents: renderSecureCoding(ctx) },
    ...effectivePolicies(ctx.config).map((policy) => ({
      path: `policy-${policy.id}.mdc`,
      contents: renderPolicyRule(policy),
    })),
  ];
}

/**
 * Double-quote + escape a value so the frontmatter is always valid YAML. Policy
 * descriptions can contain `: ` and globs start with `*` (a YAML alias sigil) —
 * both break unquoted parsing, which would stop Cursor auto-attaching the rule.
 */
function yamlStr(s: string): string {
  return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

/** Build a `.mdc` file: frontmatter block + a generated-by note + body. */
function mdc(
  front: { description?: string; globs?: string[]; alwaysApply: boolean },
  body: string,
): string {
  const lines = ["---"];
  if (front.description) lines.push(`description: ${yamlStr(front.description)}`);
  // Cursor expects `globs` as a comma-separated list, not a YAML array. Quote it
  // so the leading `**/` doesn't read as a YAML alias.
  if (front.globs && front.globs.length > 0) lines.push(`globs: ${yamlStr(front.globs.join(", "))}`);
  lines.push(`alwaysApply: ${front.alwaysApply}`);
  lines.push("---");
  lines.push("");
  lines.push(
    "> generated-by: lockstep — kept in lockstep with CI gates. Edit `fe.config.ts` and re-run `lockstep ai cursor` rather than editing this file by hand.",
  );
  lines.push("");
  lines.push(body.trimEnd());
  lines.push("");
  return lines.join("\n");
}

/** Always-on project memory: canonical commands, the work loop, TS + testing. */
function renderProjectStandards(ctx: EmitContext): string {
  const { config } = ctx;
  const appName = config.name ?? "this app";
  const mono = config.monorepo.tool !== "none" ? ` in a ${config.monorepo.tool} monorepo` : "";

  const body = `# ${appName} — project standards for Cursor

A ${config.framework} frontend${mono}. Standards, CI gates, and these rules all
derive from one policy set (\`fe.config.ts\`), so anything the pipeline rejects,
you should never write.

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
3. Respect module boundaries and the policy rules (see the \`policy-*.mdc\` rules) — CI enforces them.

## TypeScript & testing
- TypeScript is **${config.standards.typescript}**; no \`any\` escape hatches without justification.
- Coverage thresholds: statements ≥ ${config.standards.coverage.statements}%, branches ≥ ${config.standards.coverage.branches}%.
- Components get a colocated \`*.test.tsx\` (Testing Library) and \`*.stories.tsx\`.`;

  return mdc({ alwaysApply: true }, body);
}

/** The non-negotiable secret-safety clause (§7.7), always in context. */
function renderSecretSafety(): string {
  const body = `# Secret safety (non-negotiable)

Never read, print, echo, or paste the contents of \`.env*\`, \`*.pem\`, key, or
credential files. Reference secrets by variable name only
(e.g. \`process.env.SENTRY_AUTH_TOKEN\`). If a secret value appears in context,
stop and redact it as \`<REDACTED>\`. Generated code uses env-var names, never
inlined values.`;

  return mdc({ description: "Secret-safety rules — always apply", alwaysApply: true }, body);
}

/**
 * One `.mdc` per policy rule, scoped to the policy's globs so Cursor auto-attaches
 * it when editing matching files. Mirrors the ESLint rule + CLAUDE.md line the
 * same policy produces — the §6 single-source-of-truth link.
 */
function renderPolicyRule(policy: PolicyRule): string {
  const body = `# ${policy.id} (${policy.severity})

${policy.statement}${policy.rationale ? `\n\n**Why:** ${policy.rationale}` : ""}

Enforced by ESLint + CI${policy.eslintRule ? ` (ESLint: \`${policy.eslintRule}\`)` : ""}. Code that violates this rule will be rejected by \`lockstep check\`.`;

  return mdc({ description: policy.statement, globs: policy.globs, alwaysApply: false }, body);
}

/**
 * The security playbook — Cursor's counterpart to the `secure-coding-standards`
 * skill preloaded into the Claude security-reviewer subagent (§7.4). Agent-
 * requested (description only) so Cursor pulls it in for security-sensitive work.
 */
function renderSecureCoding(ctx: EmitContext): string {
  const body = `# Secure coding standards (mirrors the CI security gate)

Use these when reviewing a diff, touching auth/network/env/user-input code, or before any release.

1. Never inline secret values; reference env vars by name only. Any hardcoded key, token, password, or connection string is a CRITICAL finding.
2. No SSRF surfaces, injection (SQL/command/template), or unsafe deserialization.
3. Validate all external input at the boundary (Zod schemas on env + API responses).
4. Deploy auth is **${ctx.config.deploy.auth}** — never introduce long-lived static cloud keys.
5. Secret scanning (${ctx.config.security.secretScan}) is a required CI gate; treat a scan failure as blocking.

When you find a secret, reference it as \`<REDACTED>\` with \`file:line\` — never echo the value.`;

  return mdc(
    {
      description:
        "Security rules for reviewing and writing code — auth, network, env, user input, releases",
      alwaysApply: false,
    },
    body,
  );
}
