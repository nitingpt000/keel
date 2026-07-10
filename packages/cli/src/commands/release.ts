import { spawn } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import pc from "picocolors";
import { loadConfig } from "../context.js";
import { scanForSecrets } from "../secrets.js";

function run(cmd: string, args: string[], cwd: string): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
    child.on("close", (code) => resolve(code ?? 1));
    child.on("error", () => resolve(127));
  });
}

async function pendingChangesets(root: string): Promise<string[]> {
  try {
    const files = await fs.readdir(path.join(root, ".changeset"));
    return files.filter((f) => f.endsWith(".md") && f.toLowerCase() !== "readme.md");
  } catch {
    return [];
  }
}

/**
 * `lockstep release` — the release preflight (§5.4). Never publishes locally;
 * publishing runs in CI with OIDC/tokens. `--new` opens the Changesets prompt
 * to record a version bump.
 */
export async function releaseCommand(opts: { new?: boolean }): Promise<void> {
  const { root } = await loadConfig(process.cwd());

  if (opts.new) {
    const code = await run("pnpm", ["changeset"], root);
    process.exitCode = code;
    return;
  }

  console.log(pc.bold("\n  Release preflight\n"));

  // 1. Secret scan (fast, blocking).
  const findings = await scanForSecrets(root);
  console.log(
    findings.length === 0
      ? `  ${pc.green("✓")} no hardcoded secrets`
      : `  ${pc.red("✗")} ${findings.length} secret finding(s) — resolve before releasing`,
  );

  // 2. Pending changesets.
  const pending = await pendingChangesets(root);
  if (pending.length === 0) {
    console.log(`  ${pc.yellow("!")} no pending changesets — run ${pc.bold("lockstep release --new")} to add one`);
  } else {
    console.log(`  ${pc.green("✓")} ${pending.length} pending changeset(s): ${pc.dim(pending.join(", "))}`);
  }

  console.log(
    "\n  " +
      pc.dim("Next: run `lockstep check`, open a PR, and let CI version + publish on merge.\n  Never publish from a local machine — CI holds the credentials.\n"),
  );

  if (findings.length > 0) process.exitCode = 1;
}
