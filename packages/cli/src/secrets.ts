import { promises as fs, type Dirent } from "node:fs";
import path from "node:path";

export interface SecretFinding {
  file: string;
  line: number;
  rule: string;
}

/** Files/dirs we never descend into or scan. */
const IGNORE_DIRS = new Set(["node_modules", ".git", "dist", ".turbo", "coverage", ".lockstep"]);
const SCAN_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".json", ".yml", ".yaml", ".env", ".sh"]);

/** High-signal secret patterns. Kept conservative to avoid false positives. */
const RULES: Array<{ rule: string; re: RegExp }> = [
  { rule: "aws-access-key-id", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { rule: "private-key-block", re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { rule: "github-token", re: /\bghp_[A-Za-z0-9]{36}\b/ },
  { rule: "slack-token", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { rule: "generic-assigned-secret", re: /(?:api[_-]?key|secret|password|token)\s*[:=]\s*['"][A-Za-z0-9/+=_-]{16,}['"]/i },
];

/** The denylist the PreToolUse guard hook and scanner both use (§11). */
export const SECRET_FILE_DENYLIST = [/\.env($|\.)/, /\.pem$/, /(^|\/)(id_rsa|id_ed25519)$/, /credentials$/];

export function isSecretFile(filePath: string): boolean {
  const norm = filePath.replace(/\\/g, "/");
  if (/(^|\/)\.env\.example$/.test(norm)) return false;
  return SECRET_FILE_DENYLIST.some((re) => re.test(norm));
}

async function walk(dir: string, out: string[]): Promise<void> {
  let entries: Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (e.isDirectory()) {
      if (IGNORE_DIRS.has(e.name)) continue;
      await walk(path.join(dir, e.name), out);
    } else if (e.isFile()) {
      const ext = path.extname(e.name);
      if (SCAN_EXT.has(ext) || e.name.startsWith(".env")) out.push(path.join(dir, e.name));
    }
  }
}

/** Scan a tree for hardcoded secrets. Skips `.env.example` (names only). */
export async function scanForSecrets(root: string): Promise<SecretFinding[]> {
  const files: string[] = [];
  await walk(root, files);
  const findings: SecretFinding[] = [];

  for (const file of files) {
    const rel = path.relative(root, file).replace(/\\/g, "/");
    if (/(^|\/)\.env\.example$/.test(rel)) continue;
    let text: string;
    try {
      text = await fs.readFile(file, "utf8");
    } catch {
      continue;
    }
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!;
      for (const { rule, re } of RULES) {
        if (re.test(line)) findings.push({ file: rel, line: i + 1, rule });
      }
    }
  }
  return findings;
}
