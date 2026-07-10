import pc from "picocolors";
import { githubCiEmitter } from "@lockstep/ci-github";
import { loadConfig, makeContext } from "../context.js";
import { applyManifest } from "../apply.js";

/** `lockstep ci <provider>` — (re)generate CI workflows. */
export async function ciCommand(provider: string, opts: { dryRun?: boolean }): Promise<void> {
  const { config, root } = await loadConfig(process.cwd());

  if (provider !== "github") {
    console.log(pc.yellow(`CI provider "${provider}" is a later-phase deliverable. Only "github" is implemented.`));
    process.exitCode = 1;
    return;
  }

  const ctx = makeContext(root, { ...config, ci: { ...config.ci, provider: "github" } });
  console.log(pc.bold(`\nEmitting GitHub Actions workflows into ${pc.cyan(root)}\n`));
  await githubCiEmitter.emit(ctx);
  await applyManifest(ctx.manifest, {
    dryRun: opts.dryRun === true,
    command: "ci github",
    now: new Date().toISOString(),
  });
}
