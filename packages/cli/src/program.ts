import { Command } from "commander";
import pc from "picocolors";
import { LOCKSTEP_VERSION } from "@lockstep/core";
import { createCommand } from "./commands/create.js";
import { addCommand } from "./commands/add.js";
import { upgradeCommand } from "./commands/upgrade.js";
import { releaseCommand } from "./commands/release.js";
import { aiCommand } from "./commands/ai.js";
import { ciCommand } from "./commands/ci.js";
import { checkCommand } from "./commands/check.js";
import { doctorCommand } from "./commands/doctor.js";
import { generateCommand } from "./commands/generate.js";
import { guardSecretReadCommand, fmtCommand } from "./commands/hooks.js";

export { createCommand };

/** Build the full `lockstep` command tree. Exported so wrappers (e.g. `create-lockstep`) reuse it verbatim. */
export function buildProgram(): Command {
  const program = new Command();

  program
    .name("lockstep")
    .description("Enterprise Frontend Lifecycle CLI — one policy drives CI gates and AI guardrails.")
    .version(LOCKSTEP_VERSION, "-v, --version");

  program
    .command("create")
    .description("Scaffold a new app or monorepo")
    .argument("[name]", "project name")
    .option("--framework <framework>", "vite-react | next | remix | astro")
    .option("--monorepo <tool>", "turbo | nx | lerna | none")
    .option("--ci <provider>", "github | gitlab | azure")
    .option("--deploy <target>", "s3-cloudfront | vercel | netlify | cloudflare | k8s | none")
    .option("--ai <tool>", "claude | cursor | agnostic | none")
    .option("--yes", "non-interactive; accept defaults for every prompt")
    .option("--dry-run", "preview changes without writing")
    .action(createCommand);

  program
    .command("add")
    .description("Add a capability to an existing repo (eslint, prettier, changesets, lefthook)")
    .argument("[capabilities...]", "one or more capability names")
    .option("--dry-run", "preview changes without writing")
    .action((capabilities, opts) => addCommand(capabilities, opts));

  program
    .command("upgrade")
    .description("Re-emit Lockstep-managed artifacts with the current version; protects your edits")
    .option("--dry-run", "preview the upgrade plan without writing")
    .option("--yes", "apply without the confirmation prompt")
    .option("--force", "overwrite drifted/user-owned files too")
    .action(upgradeCommand);

  program
    .command("release")
    .description("Release preflight (secret scan + pending changesets). Publishing runs in CI.")
    .option("--new", "record a new changeset (opens the Changesets prompt)")
    .action(releaseCommand);

  program
    .command("ai")
    .description("(Re)generate AI-assistant config from the resolved policy set")
    .argument("<tool>", "claude | cursor")
    .addHelpText("after", "\n  claude → CLAUDE.md + .claude/ (skills, subagents, hooks)\n  cursor → .cursor/rules/*.mdc derived from the policy set")
    .option("--dry-run", "preview changes without writing")
    .action(aiCommand);

  program
    .command("ci")
    .description("(Re)generate CI workflows")
    .argument("<provider>", "github")
    .option("--dry-run", "preview changes without writing")
    .action(ciCommand);

  program
    .command("check")
    .description("Run all local gates (secrets, lint, types, test)")
    .option("--quiet", "suppress success output (used by hooks)")
    .option("--only <gate>", "run a single gate: secrets | lint | typecheck | test | coverage")
    .action(checkCommand);

  program
    .command("doctor")
    .description("Audit the repo against standards → scorecard + fixes")
    .option("--fix", "auto-apply available fixes (v0.2)")
    .action(doctorCommand);

  program
    .command("generate")
    .alias("g")
    .description("Generate code (component)")
    .argument("<kind>", "component")
    .argument("[name]", "PascalCase name")
    .argument("[feature]", "feature folder (default: shared)")
    .option("--dry-run", "preview changes without writing")
    .action((kind, name, feature, opts) => generateCommand(kind, name, feature, opts));

  // Hook helper subcommands referenced by the emitted .claude/settings.json.
  program.command("guard-secret-read", { hidden: true }).action(guardSecretReadCommand);
  program
    .command("fmt", { hidden: true })
    .option("--staged")
    .action(fmtCommand);

  program.configureOutput({
    outputError: (str, write) => write(pc.red(str)),
  });

  return program;
}

/**
 * Run the CLI. With no args, parses `process.argv`. Pass an explicit token list
 * (e.g. `["create", "my-app", "--yes"]`) to invoke a subcommand programmatically
 * — this is how `create-lockstep` forwards to `lockstep create`.
 */
export async function run(argv?: string[]): Promise<void> {
  const program = buildProgram();
  try {
    if (argv) {
      await program.parseAsync(argv, { from: "user" });
    } else {
      await program.parseAsync(process.argv);
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(pc.red(`\nkeel: ${message}\n`));
    process.exitCode = 1;
  }
}
