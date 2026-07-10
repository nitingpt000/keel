import { promises as fs } from "node:fs";
import path from "node:path";
import * as p from "@clack/prompts";
import pc from "picocolors";
import {
  LOCKSTEP_VERSION,
  readLedger,
  classifyOwnership,
  type Ownership,
  type EmitContext,
} from "@lockstep/core";
import { governanceEmitter } from "@lockstep/blueprints";
import { githubCiEmitter } from "@lockstep/ci-github";
import { claudeEmitter } from "@lockstep/ai-claude";
import { cursorEmitter } from "@lockstep/ai-cursor";
import { applyCapabilities } from "@lockstep/capabilities";
import { loadConfig, makeContext } from "../context.js";

/** Detect which capabilities a repo already has, so upgrade re-emits their config. */
async function presentCapabilities(root: string): Promise<string[]> {
  const checks: Array<[string, string]> = [
    ["eslint", "eslint.config.js"],
    ["prettier", ".prettierrc.json"],
    ["changesets", ".changeset/config.json"],
    ["lefthook", "lefthook.yml"],
  ];
  const present: string[] = [];
  for (const [name, marker] of checks) {
    try {
      await fs.access(path.join(root, marker));
      present.push(name);
    } catch {
      /* not present */
    }
  }
  return present;
}

async function readDisk(root: string, rel: string): Promise<string | null> {
  try {
    return await fs.readFile(path.join(root, rel), "utf8");
  } catch {
    return null;
  }
}

interface Classified {
  path: string;
  note?: string;
  ownership: Ownership | "merge";
  changed: boolean; // content differs from disk
}

/**
 * `lockstep upgrade` — re-emit Lockstep-managed artifacts with the current version and
 * config, using the change ledger to protect user code and hand-edited files
 * (§4.2, §10). Managed files that are unmodified since generation get refreshed;
 * drifted or user-owned files are reported and skipped unless `--force`.
 */
export async function upgradeCommand(opts: {
  dryRun?: boolean;
  yes?: boolean;
  force?: boolean;
}): Promise<void> {
  p.intro(pc.bgCyan(pc.black(" lockstep upgrade ")));

  const { config, root, configFile } = await loadConfig(process.cwd());
  if (!configFile) {
    p.cancel("No fe.config.ts found — run this inside a Lockstep repo.");
    return;
  }

  const ledger = await readLedger(root);
  const fromVersion = ledger.version;
  p.log.info(
    `${pc.dim("baseline")} lockstep@${fromVersion}  →  ${pc.dim("current")} lockstep@${LOCKSTEP_VERSION}` +
      (Object.keys(ledger.entries).length === 0
        ? pc.yellow("\n  no ledger found — this repo predates ledger tracking; only new files will be added safely")
        : ""),
  );

  // Re-run the managed emitters (never the one-time app scaffold source).
  const ctx: EmitContext = makeContext(root, config);
  await governanceEmitter.emit(ctx);
  if (config.ci.provider === "github") await githubCiEmitter.emit(ctx);
  if (config.ai.assistant === "claude") await claudeEmitter.emit(ctx);
  if (config.ai.assistant === "cursor") await cursorEmitter.emit(ctx);
  const caps = await presentCapabilities(root);
  if (caps.length > 0) await applyCapabilities(ctx, caps);

  // Classify every planned change against the ledger + disk.
  const classified: Classified[] = [];
  for (const change of ctx.manifest.planned) {
    if (change.contents === undefined) continue;
    if (change.mergeSafe) {
      classified.push({ path: change.path, note: change.note, ownership: "merge", changed: change.kind !== "skip" });
      continue;
    }
    const disk = await readDisk(root, change.path);
    classified.push({
      path: change.path,
      note: change.note,
      ownership: classifyOwnership(change.path, disk, ledger),
      changed: change.kind !== "skip",
    });
  }

  // Decide what to apply. Protected = drift/conflict without --force.
  const protectedPaths = new Set<string>();
  const buckets = { add: [] as string[], update: [] as string[], merge: [] as string[], unchanged: 0, protected: [] as Classified[] };

  for (const c of classified) {
    const isProtected = (c.ownership === "managed-drift" || c.ownership === "conflict") && !opts.force;
    if (isProtected) {
      protectedPaths.add(c.path);
      buckets.protected.push(c);
      continue;
    }
    if (!c.changed) {
      buckets.unchanged++;
      continue;
    }
    if (c.ownership === "merge") buckets.merge.push(c.path);
    else if (c.ownership === "new") buckets.add.push(c.path);
    else buckets.update.push(c.path); // managed-clean, or forced drift/conflict
  }

  // Print the plan.
  const line = (tag: string, style: (s: string) => string, path: string, note?: string) =>
    console.log(`  ${style(tag.padEnd(9))} ${path}${note ? pc.dim(`  (${note})`) : ""}`);
  console.log("");
  for (const path of buckets.add) line("add", pc.green, path);
  for (const path of buckets.update) line("update", pc.yellow, path);
  for (const path of buckets.merge) line("merge", pc.cyan, path, "non-destructive JSON merge");
  for (const c of buckets.protected) {
    const reason = c.ownership === "managed-drift" ? "edited since generated" : "not Lockstep-managed";
    line("protect", pc.magenta, c.path, reason);
  }

  const willWrite = buckets.add.length + buckets.update.length + buckets.merge.length;
  const parts = [
    buckets.add.length ? pc.green(`${buckets.add.length} added`) : "",
    buckets.update.length ? pc.yellow(`${buckets.update.length} updated`) : "",
    buckets.merge.length ? pc.cyan(`${buckets.merge.length} merged`) : "",
    buckets.unchanged ? pc.dim(`${buckets.unchanged} unchanged`) : "",
    buckets.protected.length ? pc.magenta(`${buckets.protected.length} protected`) : "",
  ].filter(Boolean);
  console.log("\n  " + (parts.join(pc.dim(" · ")) || pc.dim("nothing to do")));

  if (buckets.protected.length > 0 && !opts.force) {
    console.log(pc.dim(`\n  ${buckets.protected.length} file(s) protected. Review them, then re-run with ${pc.bold("--force")} to overwrite.`));
  }

  if (willWrite === 0) {
    p.outro(pc.green("Already up to date."));
    return;
  }

  if (opts.dryRun) {
    p.outro(pc.cyan("dry run — nothing written. Re-run without --dry-run to apply."));
    return;
  }

  if (!opts.yes) {
    const ok = await p.confirm({ message: `Apply ${willWrite} change(s)?` });
    if (p.isCancel(ok) || !ok) {
      p.cancel("Aborted — nothing written.");
      return;
    }
  }

  // Drop protected changes, then apply + refresh the ledger.
  ctx.manifest.retain((c) => !protectedPaths.has(c.path));
  await ctx.manifest.apply();
  const now = new Date().toISOString();
  await ctx.manifest.record("upgrade", now);
  await ctx.manifest.recordLedger(LOCKSTEP_VERSION, "upgrade", now);

  p.outro(pc.green(`Upgraded ${fromVersion} → ${LOCKSTEP_VERSION}: ${willWrite} file(s) written.`));
}
