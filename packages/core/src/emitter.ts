import { readFileSync } from "node:fs";
import type { ResolvedConfig } from "./config/schema.js";
import { ChangeManifest } from "./manifest.js";

/**
 * Version stamped into every generated artifact header (§10) and reported by
 * `lockstep --version`. Read from this package's own package.json so a Changesets
 * version bump propagates automatically — no hardcoded constant to forget.
 * `../package.json` resolves the same whether running from `src/` (dev/tests) or
 * `dist/` (built/published), since both sit one level under the package root.
 */
function readKeelVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    if (typeof pkg.version === "string") return pkg.version;
  } catch {
    /* fall through */
  }
  return "0.0.0";
}

export const LOCKSTEP_VERSION = readKeelVersion();
export const GENERATED_BY = `lockstep@${LOCKSTEP_VERSION}`;

/**
 * Context handed to every emitter (AI, CI, deploy, blueprints). Emitters queue
 * writes on the shared manifest; the CLI decides whether to preview or apply.
 */
export interface EmitContext {
  root: string;
  config: ResolvedConfig;
  manifest: ChangeManifest;
}

export interface Emitter {
  name: string;
  emit(ctx: EmitContext): Promise<void> | void;
}

/** Prefix a file body with a "generated-by" header in the right comment style. */
export function withHeader(contents: string, style: "hash" | "slash" | "html" | "md"): string {
  const line = `generated-by: ${GENERATED_BY} — edits may be overwritten by \`lockstep upgrade\``;
  switch (style) {
    case "hash":
      return `# ${line}\n${contents}`;
    case "slash":
      return `// ${line}\n${contents}`;
    case "html":
      return `<!-- ${line} -->\n${contents}`;
    case "md":
      return `<!-- ${line} -->\n\n${contents}`;
  }
}

export { ChangeManifest };
