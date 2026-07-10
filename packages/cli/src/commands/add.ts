import pc from "picocolors";
import { applyCapabilities, CAPABILITIES } from "@lockstep/capabilities";
import { loadConfig, makeContext } from "../context.js";
import { applyManifest } from "../apply.js";

/** `lockstep add <capability...>` — apply declarative modifiers to an existing repo. */
export async function addCommand(names: string[], opts: { dryRun?: boolean }): Promise<void> {
  if (!names || names.length === 0) {
    console.log(pc.bold("\nAvailable capabilities:\n"));
    for (const cap of Object.values(CAPABILITIES)) {
      console.log(`  ${pc.cyan(cap.name.padEnd(12))} ${pc.dim(cap.description)}`);
    }
    console.log(`\n  Usage: ${pc.bold("lockstep add eslint prettier")}\n`);
    return;
  }

  const { config, root } = await loadConfig(process.cwd());
  const ctx = makeContext(root, config);

  const { applied, unknown } = await applyCapabilities(ctx, names);

  if (unknown.length > 0) {
    console.log(pc.red(`\nUnknown capabilit${unknown.length > 1 ? "ies" : "y"}: ${unknown.join(", ")}`));
    console.log(pc.dim(`Available: ${Object.keys(CAPABILITIES).join(", ")}`));
    if (applied.length === 0) {
      process.exitCode = 1;
      return;
    }
  }

  console.log(pc.bold(`\nAdding ${applied.map((a) => pc.cyan(a)).join(", ")} to ${pc.cyan(root)}\n`));
  await applyManifest(ctx.manifest, {
    dryRun: opts.dryRun === true,
    command: `add ${applied.join(" ")}`,
    now: new Date().toISOString(),
  });

  if (!opts.dryRun && applied.length > 0) {
    console.log(pc.dim("  Run `pnpm install` to fetch the new dev dependencies.\n"));
  }
}
