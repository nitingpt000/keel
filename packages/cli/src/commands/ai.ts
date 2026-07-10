import pc from "picocolors";
import { claudeEmitter } from "@lockstep/ai-claude";
import { cursorEmitter } from "@lockstep/ai-cursor";
import { loadConfig, makeContext } from "../context.js";
import { applyManifest } from "../apply.js";

const EMITTERS = {
  claude: { emitter: claudeEmitter, label: "Claude Code", into: ".claude/" },
  cursor: { emitter: cursorEmitter, label: "Cursor", into: ".cursor/rules/" },
} as const;

type Tool = keyof typeof EMITTERS;

/** `lockstep ai <tool>` — (re)generate AI-assistant config from the resolved policy set. */
export async function aiCommand(tool: string, opts: { dryRun?: boolean }): Promise<void> {
  const { config, root } = await loadConfig(process.cwd());

  if (!(tool in EMITTERS)) {
    console.log(pc.red(`Unknown AI tool "${tool}". Supported: ${Object.keys(EMITTERS).join(", ")}.`));
    process.exitCode = 1;
    return;
  }

  const { emitter, label, into } = EMITTERS[tool as Tool];
  // Force the requested assistant regardless of config.ai for an explicit `lockstep ai <tool>`.
  const ctx = makeContext(root, { ...config, ai: { ...config.ai, assistant: tool as Tool } });
  console.log(pc.bold(`\nEmitting ${label} config (${pc.cyan(into)}) into ${pc.cyan(root)}\n`));
  await emitter.emit(ctx);
  await applyManifest(ctx.manifest, {
    dryRun: opts.dryRun === true,
    command: `ai ${tool}`,
    now: new Date().toISOString(),
  });
}
