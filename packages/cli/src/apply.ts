import pc from "picocolors";
import { LOCKSTEP_VERSION, type ChangeManifest } from "@lockstep/core";

const KIND_STYLE: Record<string, (s: string) => string> = {
  create: pc.green,
  overwrite: pc.yellow,
  skip: pc.dim,
  delete: pc.red,
};

/**
 * Preview or apply a manifest. In dry-run mode it prints the planned changes
 * and touches nothing; otherwise it applies atomically and records the manifest
 * for `lockstep upgrade` diffing (§4.2). Returns nothing; throws on write error.
 */
export async function applyManifest(
  manifest: ChangeManifest,
  opts: { dryRun: boolean; command: string; now: string },
): Promise<void> {
  const changes = manifest.planned;
  const summary = manifest.summary();

  for (const c of changes) {
    if (c.kind === "skip") continue;
    const style = KIND_STYLE[c.kind] ?? ((s: string) => s);
    const tag = c.kind.padEnd(9);
    console.log(`  ${style(tag)} ${c.path}${c.note ? pc.dim(`  (${c.note})`) : ""}`);
  }

  const parts = [
    summary.create ? pc.green(`${summary.create} created`) : "",
    summary.overwrite ? pc.yellow(`${summary.overwrite} overwritten`) : "",
    summary.skip ? pc.dim(`${summary.skip} unchanged`) : "",
    summary.delete ? pc.red(`${summary.delete} deleted`) : "",
  ].filter(Boolean);
  console.log("\n  " + (parts.join(pc.dim(" · ")) || pc.dim("no changes")));

  if (opts.dryRun) {
    console.log(pc.cyan("\n  dry run — nothing written. Re-run without --dry-run to apply.\n"));
    return;
  }
  await manifest.apply();
  await manifest.record(opts.command, opts.now);
  await manifest.recordLedger(LOCKSTEP_VERSION, opts.command, opts.now);
}
