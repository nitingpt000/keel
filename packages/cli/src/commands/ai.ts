import pc from "picocolors";
import { claudeEmitter } from "@keel/ai-claude";
import { loadConfig, makeContext } from "../context.js";
import { applyManifest } from "../apply.js";

/** `keel ai <tool>` — (re)generate AI-assistant config from the resolved policy set. */
export async function aiCommand(tool: string, opts: { dryRun?: boolean }): Promise<void> {
  const { config, root } = await loadConfig(process.cwd());

  if (tool === "cursor") {
    console.log(pc.yellow("The Cursor adapter is a v0.4 deliverable — not yet implemented."));
    return;
  }
  if (tool !== "claude") {
    console.log(pc.red(`Unknown AI tool "${tool}". Supported: claude (cursor coming in v0.4).`));
    process.exitCode = 1;
    return;
  }

  // Force the claude path regardless of config.ai for an explicit `keel ai claude`.
  const ctx = makeContext(root, { ...config, ai: { ...config.ai, assistant: "claude" } });
  console.log(pc.bold(`\nEmitting Claude Code config into ${pc.cyan(root)}\n`));
  await claudeEmitter.emit(ctx);
  await applyManifest(ctx.manifest, {
    dryRun: opts.dryRun === true,
    command: "ai claude",
    now: new Date().toISOString(),
  });
}
