# AI adapters

Lockstep emits your AI assistant's configuration from the **same policy set** as the
CI gates, so the assistant is told exactly what the pipeline will enforce. Pick
your assistant in `fe.config.ts` (`ai.assistant`) or with `lockstep create --ai`.

## Claude Code

```bash
lockstep ai claude
```

Emits, all derived from `fe.config.ts`:

- **`CLAUDE.md`** — always-loaded project memory: canonical commands, the work
  loop, the policy rules, and a hard secret-safety clause.
- **`.claude/skills/`** — task skills (new-component, write-tests, review-diff,
  cut-release, deploy, audit-standards, secure-coding-standards).
- **`.claude/agents/`** — subagents (code-reviewer, test-writer, security-reviewer,
  a11y-auditor, perf-budget) with read-only tools where appropriate.
- **`.claude/settings.json`** — hooks: auto-format on write, a `PreToolUse` hook
  that blocks reading `.env`/secret files, and a test gate on subagent stop.

## Cursor

```bash
lockstep ai cursor
```

Emits **`.cursor/rules/*.mdc`** — Cursor Project Rules with frontmatter that
controls when each rule is injected:

| File | Mode | When Cursor applies it |
| --- | --- | --- |
| `project-standards.mdc` | `alwaysApply: true` | always in context |
| `secret-safety.mdc` | `alwaysApply: true` | always in context |
| `secure-coding.mdc` | agent-requested | pulled in for security-sensitive work |
| `policy-<id>.mdc` | scoped by `globs` | auto-attached when editing matching files |

Each `policy-<id>.mdc` mirrors the ESLint rule and CLAUDE.md line the same policy
produces, so Cursor's guidance matches the gate exactly.

## Switching or running both

The emitters are idempotent — re-running only rewrites what changed (tracked by
the [ledger](/guide/upgrades)). You can switch assistants by changing
`ai.assistant` and re-running, or emit both:

```bash
lockstep ai claude
lockstep ai cursor
```

`lockstep doctor` is assistant-aware and scores whichever adapter your config selects.
