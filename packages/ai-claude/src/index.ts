import { withHeader, type EmitContext, type Emitter } from "@lockstep/core";
import { renderClaudeMd } from "./claudeMd.js";
import { renderSkills } from "./skills.js";
import { renderSubagents } from "./subagents.js";
import { renderCommands } from "./commands.js";
import { renderSettingsJson } from "./hooks.js";

export { renderClaudeMd, renderSkills, renderSubagents, renderCommands, renderSettingsJson };

/**
 * The Claude Code emitter (§7). Queues CLAUDE.md, skills, subagents, commands,
 * and settings.json onto the shared change manifest — all derived from the
 * resolved config + policy set so they stay in lockstep with the CI gates.
 */
export const claudeEmitter: Emitter = {
  name: "ai-claude",
  async emit(ctx: EmitContext) {
    if (ctx.config.ai.assistant !== "claude") return;

    await ctx.manifest.write("CLAUDE.md", withHeader(renderClaudeMd(ctx), "md"), "root project memory");

    for (const skill of renderSkills(ctx)) {
      await ctx.manifest.write(`.claude/skills/${skill.path}`, skill.contents, "skill");
    }
    for (const agent of renderSubagents(ctx)) {
      await ctx.manifest.write(`.claude/agents/${agent.path}`, agent.contents, "subagent");
    }
    for (const cmd of renderCommands(ctx)) {
      await ctx.manifest.write(`.claude/commands/${cmd.path}`, cmd.contents, "slash command");
    }
    await ctx.manifest.write(".claude/settings.json", renderSettingsJson(ctx), "hooks");
  },
};
