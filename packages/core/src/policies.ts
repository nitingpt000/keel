import type { PolicyRule, ResolvedConfig } from "./config/schema.js";

/**
 * The default policy set — authored once, emitted to ESLint, CI, CLAUDE.md, and
 * CONTRIBUTING (§6). Orgs extend this via `standards.policies` in their preset.
 */
export const DEFAULT_POLICIES: PolicyRule[] = [
  {
    id: "no-fetch-in-components",
    statement:
      "Never call `fetch` directly in a component — use the typed API client in `src/lib/api`.",
    rationale:
      "Centralizes error handling, auth, and retries; keeps components testable and free of network concerns.",
    severity: "error",
    eslintRule: "no-restricted-globals",
    globs: ["**/*.tsx"],
  },
  {
    id: "respect-module-boundaries",
    statement:
      "Respect module boundaries: `features/*` may not import from `apps/*`, and packages may not import app code.",
    rationale: "Prevents cyclic, un-shippable coupling as the monorepo grows.",
    severity: "error",
    eslintRule: "boundaries/element-types",
    globs: ["**/*.{ts,tsx}"],
  },
  {
    id: "no-secret-values-in-code",
    statement:
      "Never inline secret values — reference environment variables by name only (e.g. `process.env.SENTRY_AUTH_TOKEN`).",
    rationale:
      "Secrets in source leak through git history, logs, and AI context. OIDC + env vars keep them out.",
    severity: "error",
    globs: ["**/*.{ts,tsx,js,jsx}"],
  },
  {
    id: "colocate-tests-and-stories",
    statement:
      "Every component ships with a colocated `*.test.tsx` and `*.stories.tsx`, and is exported from its feature barrel.",
    rationale: "Keeps coverage and the component catalog in lockstep with the code.",
    severity: "warn",
    globs: ["**/*.tsx"],
  },
];

/** Merge preset/default policies with any repo-local additions (id-deduped). */
export function effectivePolicies(config: ResolvedConfig): PolicyRule[] {
  const byId = new Map<string, PolicyRule>();
  for (const p of DEFAULT_POLICIES) byId.set(p.id, p);
  for (const p of config.standards.policies) byId.set(p.id, p);
  return [...byId.values()];
}
