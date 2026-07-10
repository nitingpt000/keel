import { run } from "@keel/cli";

/**
 * `npm create keel@latest [name] [flags]` (and the pnpm/yarn/bun equivalents)
 * resolve to this package's bin. We forward straight to `keel create`, reusing
 * the exact same scaffolding flow, prompts, and flags — no duplicated logic.
 *
 * Examples:
 *   npm create keel@latest my-app
 *   pnpm create keel my-app --ai cursor --yes
 */
void run(["create", ...process.argv.slice(2)]);
