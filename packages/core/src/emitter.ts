import type { ResolvedConfig } from "./config/schema.js";
import { ChangeManifest } from "./manifest.js";

/** Version stamped into every generated artifact header (§10). */
export const KEEL_VERSION = "0.1.0";
export const GENERATED_BY = `keel@${KEEL_VERSION}`;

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
  const line = `generated-by: ${GENERATED_BY} — edits may be overwritten by \`keel upgrade\``;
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
