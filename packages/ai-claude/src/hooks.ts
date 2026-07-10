import type { EmitContext } from "@lockstep/core";

/**
 * `.claude/settings.json` hooks (§7.6). Enforcement lives in the harness, not
 * the model: auto-format on write, block reads of secret files, and a test gate
 * when work finishes.
 */
export function renderSettingsJson(_ctx: EmitContext): string {
  const settings = {
    hooks: {
      PostToolUse: [
        {
          matcher: "Write|Edit",
          hooks: [{ type: "command", command: "lockstep fmt --staged", timeout: 30 }],
        },
      ],
      PreToolUse: [
        {
          matcher: "Read",
          hooks: [{ type: "command", command: "lockstep guard-secret-read", timeout: 5 }],
        },
      ],
      SubagentStop: [
        { hooks: [{ type: "command", command: "lockstep check --quiet" }] },
      ],
    },
  };
  return JSON.stringify(settings, null, 2) + "\n";
}
