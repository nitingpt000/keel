import type { EmitContext } from "@lockstep/core";

/**
 * A capability is a declarative modifier (§4.2): it patches package.json,
 * writes config files, and adjusts scripts on an EXISTING repo. `lockstep add
 * <name>` runs one; `lockstep create` runs the default set. Modifiers are
 * idempotent — re-running merges rather than duplicating.
 */
export interface Capability {
  name: string;
  description: string;
  /** Other capabilities this one implies (applied first, deduped). */
  requires?: string[];
  apply(ctx: EmitContext): Promise<void> | void;
}

/** Pinned versions for everything a capability installs. */
export const VERSIONS = {
  eslint: "^9.17.0",
  "@eslint/js": "^9.17.0",
  "typescript-eslint": "^8.18.1",
  globals: "^15.14.0",
  "eslint-plugin-jsx-a11y": "^6.10.2",
  "eslint-plugin-boundaries": "^5.0.1",
  "eslint-import-resolver-typescript": "^3.7.0",
  prettier: "^3.4.2",
  "@changesets/cli": "^2.27.11",
  lefthook: "^1.10.1",
} as const;
