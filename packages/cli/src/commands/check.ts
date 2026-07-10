import { spawn } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import pc from "picocolors";
import { loadConfig } from "../context.js";
import { scanForSecrets } from "../secrets.js";

interface GateResult {
  name: string;
  status: "pass" | "fail" | "skip";
  detail?: string;
}

function run(cmd: string, args: string[], cwd: string): Promise<{ code: number }> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
    child.on("close", (code) => resolve({ code: code ?? 1 }));
    child.on("error", () => resolve({ code: 127 }));
  });
}

async function hasScript(root: string, script: string): Promise<boolean> {
  try {
    const pkg = JSON.parse(await fs.readFile(path.join(root, "package.json"), "utf8"));
    return Boolean(pkg.scripts?.[script]);
  } catch {
    return false;
  }
}

/**
 * `lockstep check` — runs every local gate. The same gates run in CI, so a green
 * check means a green pipeline (§5.2). `--quiet` is used by the SubagentStop
 * hook; `--only` narrows to a single gate.
 */
export async function checkCommand(opts: { quiet?: boolean; only?: string }): Promise<void> {
  const { root } = await loadConfig(process.cwd());
  const only = opts.only;
  const results: GateResult[] = [];

  const wantsCode = !only || ["lint", "typecheck", "test", "coverage"].includes(only);

  // Secret scan — always runs (fast, in-process, no external tool needed).
  if (!only || only === "secrets") {
    const findings = await scanForSecrets(root);
    results.push({
      name: "secret-scan",
      status: findings.length === 0 ? "pass" : "fail",
      detail:
        findings.length === 0
          ? "no hardcoded secrets found"
          : findings.map((f) => `${f.file}:${f.line} ${f.rule}`).join("; "),
    });
  }

  // Code gates — delegated to the repo's package scripts via turbo/pnpm.
  const gateScripts: Array<[string, string]> = [
    ["typecheck", "typecheck"],
    ["lint", "lint"],
    ["test", "test"],
  ];
  for (const [gate, script] of gateScripts) {
    if (only && only !== gate && !(only === "coverage" && gate === "test")) continue;
    if (!wantsCode) continue;
    if (!(await hasScript(root, script))) {
      results.push({ name: gate, status: "skip", detail: "no script; run `pnpm install` first" });
      continue;
    }
    if (!opts.quiet) console.log(pc.dim(`\n▸ ${gate}`));
    const { code } = await run("pnpm", ["run", script], root);
    results.push({ name: gate, status: code === 0 ? "pass" : "fail" });
  }

  const failed = results.filter((r) => r.status === "fail");
  console.log("");
  for (const r of results) {
    const badge =
      r.status === "pass" ? pc.green("✓ pass") : r.status === "fail" ? pc.red("✗ fail") : pc.dim("– skip");
    console.log(`  ${badge}  ${r.name}${r.detail ? pc.dim(`  ${r.detail}`) : ""}`);
  }
  console.log("");

  if (failed.length > 0) {
    console.log(pc.red(`  ${failed.length} gate(s) failed.\n`));
    process.exitCode = 1;
  } else if (!opts.quiet) {
    console.log(pc.green("  All gates green.\n"));
  }
}
