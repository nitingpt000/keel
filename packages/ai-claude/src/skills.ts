import type { EmitContext } from "@lockstep/core";

export interface SkillFile {
  /** Path relative to `.claude/skills/`, e.g. "new-component/SKILL.md". */
  path: string;
  contents: string;
}

/**
 * Default skill set (§7.3). Descriptions are written "pushy" (trigger-first)
 * because Claude under-triggers skills. Task skills are invocable as `/name`.
 */
export function renderSkills(ctx: EmitContext): SkillFile[] {
  const cov = ctx.config.standards.coverage;

  const newComponent = `---
name: new-component
description: >
  Create a new React component that matches this repo's conventions (colocated
  test, Storybook story, barrel export, module boundaries). Use this whenever
  the user asks to add, create, or scaffold a component, element, widget, or UI
  piece — even if they don't say the word "component".
argument-hint: <ComponentName> [feature]
allowed-tools: Read, Write, Edit, Bash
---
## Instructions
Generate the component via the repo's generator so output stays consistent:

!\`lockstep g component $ARGUMENTS --dry-run\`

Review the planned files, then run the same command without \`--dry-run\`. Ensure the component:
- lives under the correct feature (respect module boundaries),
- has a colocated \`*.test.tsx\` (Testing Library) and \`*.stories.tsx\`,
- is exported from the feature's barrel,
- passes \`lockstep check\` before you report done.
`;

  const writeTests = `---
name: write-tests
description: >
  Write or extend tests for changed code. Use whenever the user asks to add
  tests, improve coverage, or when a change lands without matching tests.
argument-hint: [path-or-glob]
allowed-tools: Read, Write, Edit, Bash
---
## Current coverage gaps
!\`lockstep check --only=coverage --quiet\`

## Instructions
Write Testing Library tests for the changed files only. Cover the happy path,
one error path, and any branch logic. Coverage must stay above statements
${cov.statements}% / branches ${cov.branches}%. Run \`pnpm test\` and confirm green.
`;

  const reviewDiff = `---
name: review-diff
description: >
  Review the current diff before a commit or PR. Use when the user says review,
  check my changes, or is about to commit/push.
allowed-tools: Read, Grep, Glob, Bash
---
## The diff
!\`git diff HEAD\`

## Instructions
Review by severity (critical → nit). Check correctness, the repo's policy rules,
missing tests, and accessibility on changed components. Then run \`lockstep check\`
and report anything it flags. Do not modify files — report findings only.
`;

  const cutRelease = `---
name: cut-release
description: >
  Cut a release using this repo's release flow. Use when the user says release,
  ship a version, publish, or bump the version.
allowed-tools: Bash, Read
---
## Current state
!\`git log $(git describe --tags --abbrev=0 2>/dev/null)..HEAD --oneline\`

## Instructions
1. Confirm all commits follow Conventional Commits; flag any that don't.
2. Run \`lockstep check\`. Do not proceed if gates fail.
3. Summarize the changelog the release will produce and ask for confirmation
   before pushing to the release branch. Never bypass CI.
`;

  const deploy = `---
name: deploy
description: >
  Walk through a deployment. Use when the user says deploy, push to
  staging/prod, or release to an environment.
allowed-tools: Bash, Read
---
## Instructions
Deployment runs through CI (${ctx.config.deploy.target}, auth: ${ctx.config.deploy.auth}),
never from a local machine. Confirm the target environment, run \`lockstep check\`,
then trigger the deploy workflow. Environment promotion (dev → staging → prod)
requires the manual approval gate — do not attempt to bypass it.
`;

  const auditStandards = `---
name: audit-standards
description: >
  Audit this repo against Lockstep standards and explain the scorecard. Use when the
  user asks how healthy the repo is, what's missing, or to run doctor.
allowed-tools: Bash, Read
---
## Scorecard
!\`lockstep doctor\`

## Instructions
Explain the scorecard dimension by dimension. For each gap, give the concrete
fix and whether \`lockstep doctor --fix\` can apply it automatically.
`;

  return [
    { path: "new-component/SKILL.md", contents: newComponent },
    { path: "write-tests/SKILL.md", contents: writeTests },
    { path: "review-diff/SKILL.md", contents: reviewDiff },
    { path: "cut-release/SKILL.md", contents: cutRelease },
    { path: "deploy/SKILL.md", contents: deploy },
    { path: "audit-standards/SKILL.md", contents: auditStandards },
    { path: "secure-coding-standards/SKILL.md", contents: renderSecureCodingSkill(ctx) },
  ];
}

/**
 * The security skill preloaded into the security-reviewer subagent (§7.4). It
 * renders the repo's actual policy rules so the AI's security bar matches the
 * CI security gate exactly (the §6 single-source-of-truth link).
 */
function renderSecureCodingSkill(ctx: EmitContext): string {
  const secretPolicy =
    "Never inline secret values; reference env vars by name only. Any hardcoded key, token, password, or connection string is a CRITICAL finding.";
  return `---
name: secure-coding-standards
description: >
  This repo's security rules for reviewing and writing code. Use when reviewing
  a diff, touching auth/network/env/user-input code, or before any release.
---
## Rules (mirrors the CI security gate)
1. ${secretPolicy}
2. No SSRF surfaces, injection (SQL/command/template), or unsafe deserialization.
3. Validate all external input at the boundary (Zod schemas on env + API responses).
4. Deploy auth is **${ctx.config.deploy.auth}** — never introduce long-lived static cloud keys.
5. Secret scanning (${ctx.config.security.secretScan}) is a required CI gate; treat a scan
   failure as blocking.

When you find a secret, reference it as \`<REDACTED>\` with \`file:line\` — never echo the value.
`;
}
