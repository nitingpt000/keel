import type { EmitContext } from "@lockstep/core";
import type { Capability } from "./types.js";
import { eslintCapability } from "./eslint.js";
import { prettierCapability } from "./prettier.js";
import { changesetsCapability } from "./changesets.js";
import { lefthookCapability } from "./lefthook.js";

export type { Capability } from "./types.js";
export { VERSIONS } from "./types.js";
export { eslintCapability, prettierCapability, changesetsCapability, lefthookCapability };

/** The capability registry — what `lockstep add <name>` can install. */
export const CAPABILITIES: Record<string, Capability> = {
  eslint: eslintCapability,
  prettier: prettierCapability,
  changesets: changesetsCapability,
  lefthook: lefthookCapability,
};

/** Capabilities every `lockstep create` includes by default. */
export const DEFAULT_CAPABILITIES = ["eslint", "prettier", "changesets"] as const;

export function getCapability(name: string): Capability | undefined {
  return CAPABILITIES[name];
}

/**
 * Apply one or more capabilities (resolving `requires` first, deduped) onto the
 * shared manifest. Unknown names are returned so the caller can report them.
 */
export async function applyCapabilities(
  ctx: EmitContext,
  names: string[],
): Promise<{ applied: string[]; unknown: string[] }> {
  const unknown: string[] = [];
  const order: string[] = [];
  const seen = new Set<string>();

  const visit = (name: string) => {
    if (seen.has(name)) return;
    const cap = CAPABILITIES[name];
    if (!cap) {
      unknown.push(name);
      return;
    }
    seen.add(name);
    for (const dep of cap.requires ?? []) visit(dep);
    order.push(name);
  };
  for (const n of names) visit(n);

  for (const name of order) {
    await CAPABILITIES[name]!.apply(ctx);
  }
  return { applied: order, unknown };
}
