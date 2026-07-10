import type { EmitContext, Emitter } from "@lockstep/core";
import { renderRules } from "./rules.js";

export { renderRules };
export type { RuleFile } from "./rules.js";

/**
 * The Cursor emitter (§7, Cursor adapter). Queues `.cursor/rules/*.mdc` onto the
 * shared change manifest — all derived from the resolved config + policy set, so
 * a Cursor repo's guardrails stay in lockstep with the CI gates exactly like the
 * Claude emitter does.
 */
export const cursorEmitter: Emitter = {
  name: "ai-cursor",
  async emit(ctx: EmitContext) {
    if (ctx.config.ai.assistant !== "cursor") return;

    for (const rule of renderRules(ctx)) {
      await ctx.manifest.write(`.cursor/rules/${rule.path}`, rule.contents, "cursor rule");
    }
  },
};
