import { spawn } from "node:child_process";
import { join } from "node:path";
import { isSecretFile } from "../secrets.js";

/**
 * `lockstep guard-secret-read` — the PreToolUse backstop (§7.6). Claude Code passes
 * the hook a JSON payload on stdin; if the file being read matches the secret
 * denylist we exit non-zero to block the read, so secrets never enter context.
 */
export async function guardSecretReadCommand(): Promise<void> {
  const payload = await readStdin();
  let filePath = "";
  try {
    const json = JSON.parse(payload || "{}");
    filePath = json?.tool_input?.file_path ?? json?.tool_input?.path ?? json?.file_path ?? "";
  } catch {
    // No/!JSON payload (e.g. invoked manually) — allow.
    process.exit(0);
  }

  if (filePath && isSecretFile(filePath)) {
    // stderr is surfaced to the model; exit 2 signals "block" to Claude Code.
    process.stderr.write(
      `Blocked: ${filePath} matches the secret denylist. Reference secrets by variable name only.\n`,
    );
    process.exit(2);
  }
  process.exit(0);
}

/**
 * `lockstep fmt` — the PostToolUse formatter hook. Runs Prettier if the repo has it
 * (added by `lockstep add prettier`); otherwise exits cleanly so the hook never
 * blocks. Best-effort: a formatter error must not break the harness.
 */
export async function fmtCommand(_opts: { staged?: boolean }): Promise<void> {
  const { loadConfig } = await import("../context.js");
  const { root } = await loadConfig(process.cwd());
  const hasPrettier = await fileExists(join(root, "node_modules", ".bin", process.platform === "win32" ? "prettier.CMD" : "prettier"));
  const hasConfig = await fileExists(join(root, ".prettierrc.json"));
  if (!hasPrettier || !hasConfig) process.exit(0);

  await new Promise<void>((resolve) => {
    const child = spawn("pnpm", ["prettier", "--write", "."], {
      cwd: root,
      stdio: "ignore",
      shell: process.platform === "win32",
    });
    child.on("close", () => resolve());
    child.on("error", () => resolve());
  });
  process.exit(0);
}

async function fileExists(p: string): Promise<boolean> {
  const { access } = await import("node:fs/promises");
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    if (process.stdin.isTTY) return resolve("");
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => resolve(data));
    process.stdin.on("error", () => resolve(""));
    // Safety timeout so the hook never hangs the harness.
    setTimeout(() => resolve(data), 2000);
  });
}
