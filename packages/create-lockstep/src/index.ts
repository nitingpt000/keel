import { run } from "@lockstep/cli";

/**
 * `npm create lockstep@latest [name] [flags]` (and the pnpm/yarn/bun equivalents)
 * resolve to this package's bin. We forward straight to `lockstep create`, reusing
 * the exact same scaffolding flow, prompts, and flags — no duplicated logic.
 *
 * Examples:
 *   npm create lockstep@latest my-app
 *   pnpm create lockstep my-app --ai cursor --yes
 */
void run(["create", ...process.argv.slice(2)]);
