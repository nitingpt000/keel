import path from "node:path";
import { promises as fs } from "node:fs";
import * as p from "@clack/prompts";
import pc from "picocolors";
import {
  resolveConfig,
  ChangeManifest,
  GENERATED_BY,
  type KeelConfigInput,
  type EmitContext,
} from "@lockstep/core";
import { scaffoldEmitter } from "@lockstep/blueprints";
import { githubCiEmitter } from "@lockstep/ci-github";
import { claudeEmitter } from "@lockstep/ai-claude";
import { cursorEmitter } from "@lockstep/ai-cursor";
import { applyCapabilities, DEFAULT_CAPABILITIES } from "@lockstep/capabilities";
import { applyManifest } from "../apply.js";

export interface CreateOptions {
  framework?: KeelConfigInput["framework"];
  monorepo?: string;
  ci?: string;
  deploy?: string;
  ai?: string;
  yes?: boolean;
  dryRun?: boolean;
}

export async function createCommand(nameArg: string | undefined, opts: CreateOptions): Promise<void> {
  p.intro(pc.bgCyan(pc.black(" lockstep create ")));

  const nonInteractive = opts.yes === true;

  const name =
    nameArg ??
    (nonInteractive
      ? "lockstep-app"
      : ((await p.text({
          message: "Project name?",
          placeholder: "acme-portal",
          defaultValue: "lockstep-app",
        })) as string));

  if (p.isCancel(name)) return void p.cancel("Cancelled.");

  const framework =
    opts.framework ??
    (nonInteractive
      ? "vite-react"
      : ((await p.select({
          message: "Framework?",
          initialValue: "vite-react",
          options: [
            { value: "vite-react", label: "Vite + React (default)" },
            { value: "next", label: "Next.js" },
            { value: "remix", label: "Remix" },
            { value: "astro", label: "Astro" },
          ],
        })) as KeelConfigInput["framework"]));
  if (p.isCancel(framework)) return void p.cancel("Cancelled.");

  const ai =
    opts.ai ??
    (nonInteractive
      ? "claude"
      : ((await p.select({
          message: "Which AI assistant do you use?",
          initialValue: "claude",
          options: [
            { value: "claude", label: "Claude Code (CLAUDE.md, skills, subagents, hooks)" },
            { value: "cursor", label: "Cursor (.cursor/rules/*.mdc derived from the policy set)" },
            { value: "agnostic", label: "Tool-neutral (AGENTS.md only) — later phase" },
            { value: "none", label: "None" },
          ],
        })) as string));
  if (p.isCancel(ai)) return void p.cancel("Cancelled.");

  const deploy = opts.deploy ?? "s3-cloudfront";

  const input: KeelConfigInput = {
    name,
    framework: framework as KeelConfigInput["framework"],
    monorepo: { tool: (opts.monorepo as "turbo") ?? "turbo" },
    ci: { provider: (opts.ci as "github") ?? "github" },
    deploy: { target: deploy as "s3-cloudfront", auth: "oidc" },
    ai: { assistant: ai as "claude" },
    standards: { bundleBudget: { "apps/web": "180kb" } },
  };

  const config = resolveConfig([input]);
  const targetDir = path.resolve(process.cwd(), name);

  // Guard: don't clobber a non-empty directory.
  try {
    const entries = await fs.readdir(targetDir);
    if (entries.length > 0 && !opts.dryRun) {
      p.cancel(`Directory ${pc.yellow(name)} already exists and is not empty.`);
      // Non-zero exit so CI/automation (`lockstep create x && next`) sees the refusal.
      process.exitCode = 1;
      return;
    }
  } catch {
    /* fresh dir — good */
  }

  const manifest = new ChangeManifest(targetDir, GENERATED_BY);
  const ctx: EmitContext = { root: targetDir, config, manifest };

  const s = p.spinner();
  s.start("Planning scaffold, standards, CI, and AI guardrails");
  await scaffoldEmitter.emit(ctx);
  await applyCapabilities(ctx, [...DEFAULT_CAPABILITIES]); // eslint + prettier + changesets
  if (config.ci.provider === "github") await githubCiEmitter.emit(ctx);
  if (config.ai.assistant === "claude") await claudeEmitter.emit(ctx);
  if (config.ai.assistant === "cursor") await cursorEmitter.emit(ctx);
  s.stop("Plan ready");

  console.log("");
  await applyManifest(manifest, {
    dryRun: opts.dryRun === true,
    command: "create",
    now: new Date().toISOString(),
  });

  if (!opts.dryRun) {
    p.note(
      [
        `cd ${name}`,
        "pnpm install",
        "pnpm format     # format the generated files with Prettier",
        "pnpm dev        # http://localhost:5173",
        "pnpm check      # run the local gates (lint, types, tests)",
      ].join("\n"),
      "Next steps",
    );
  }
  p.outro(pc.green("Done — CI gates and AI guardrails derive from the same fe.config.ts."));
}
