import type { EmitContext } from "@lockstep/core";

export interface CommandFile {
  /** Path relative to `.claude/commands/`, e.g. "check.md". */
  path: string;
  contents: string;
}

/** Slash-command shortcuts (§7.5) — thinner than skills, for common one-shots. */
export function renderCommands(_ctx: EmitContext): CommandFile[] {
  const check = `---
description: Run all local quality gates and summarize failures.
allowed-tools: Bash, Read
---
Run the full gate suite and report concisely:

!\`lockstep check\`

For each failure, give the file, the rule, and the minimal fix. Do not fix
anything yet — wait for my go-ahead.
`;

  const ship = `---
description: Run the release preflight (checks only — does not publish).
allowed-tools: Bash, Read
---
Run the release preflight and stop before any push:

!\`lockstep check\`

Confirm commits follow Conventional Commits, summarize the changelog that would
be produced, and wait for my confirmation. Never bypass CI.
`;

  const audit = `---
description: Run lockstep doctor and explain the scorecard.
allowed-tools: Bash, Read
---
!\`lockstep doctor\`

Explain the scorecard by dimension and list the top three fixes by impact.
`;

  return [
    { path: "check.md", contents: check },
    { path: "ship.md", contents: ship },
    { path: "audit.md", contents: audit },
  ];
}
