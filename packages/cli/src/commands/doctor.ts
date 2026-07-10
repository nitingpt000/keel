import { promises as fs } from "node:fs";
import path from "node:path";
import pc from "picocolors";
import { loadConfig } from "../context.js";
import { scanForSecrets } from "../secrets.js";

interface Check {
  label: string;
  pass: boolean;
  fix: string;
}
interface Dimension {
  name: string;
  weight: number;
  checks: Check[];
}

async function exists(root: string, rel: string): Promise<boolean> {
  try {
    await fs.access(path.join(root, rel));
    return true;
  } catch {
    return false;
  }
}
async function read(root: string, rel: string): Promise<string | null> {
  try {
    return await fs.readFile(path.join(root, rel), "utf8");
  } catch {
    return null;
  }
}

/** `lockstep doctor` — audit an existing repo against standards (§12). */
export async function doctorCommand(_opts: { fix?: boolean }): Promise<void> {
  const { config, root, configFile } = await loadConfig(process.cwd());

  const gitignore = (await read(root, ".gitignore")) ?? "";
  const deployYml = (await read(root, ".github/workflows/deploy.yml")) ?? "";
  const qualityYml = (await read(root, ".github/workflows/quality-gates.yml")) ?? "";
  const settings = (await read(root, ".claude/settings.json")) ?? "";
  const secretFindings = await scanForSecrets(root);

  const dimensions: Dimension[] = [
    {
      name: "Standards",
      weight: 15,
      checks: [
        { label: "fe.config.ts present", pass: Boolean(configFile), fix: "run `lockstep create` or add fe.config.ts" },
        { label: "TypeScript strict", pass: config.standards.typescript === "strict", fix: "set standards.typescript = 'strict'" },
        { label: ".editorconfig present", pass: await exists(root, ".editorconfig"), fix: "add an .editorconfig" },
        { label: "ESLint configured", pass: (await exists(root, "eslint.config.js")) || (await exists(root, "eslint.config.mjs")), fix: "run `lockstep add eslint`" },
        { label: "Prettier configured", pass: (await exists(root, ".prettierrc.json")) || (await exists(root, ".prettierrc")), fix: "run `lockstep add prettier`" },
        { label: "Lockstep change ledger present", pass: await exists(root, ".lockstep/ledger.json"), fix: "run `lockstep upgrade --force` to adopt ledger tracking for safe re-emits" },
      ],
    },
    {
      name: "Testing",
      weight: 15,
      checks: [
        { label: "coverage thresholds set", pass: config.standards.coverage.statements > 0, fix: "set standards.coverage in fe.config.ts" },
        { label: "app test setup present", pass: await exists(root, "apps/web/vite.config.ts"), fix: "wire Vitest into the app" },
      ],
    },
    {
      name: "CI/CD",
      weight: 20,
      checks: [
        { label: "quality-gates workflow", pass: qualityYml.length > 0, fix: "run `lockstep ci github`" },
        { label: "deploy uses OIDC (not static keys)", pass: deployYml.includes("role-to-assume") && !deployYml.includes("aws-access-key-id"), fix: "set deploy.auth = 'oidc' and re-run `lockstep ci github`" },
        { label: "affected-only builds", pass: qualityYml.includes("--filter"), fix: "set ci.affectedOnly = true" },
        { label: "changesets release wiring", pass: await exists(root, ".changeset/config.json"), fix: "run `lockstep add changesets`" },
      ],
    },
    {
      name: "Security",
      weight: 20,
      checks: [
        { label: ".env git-ignored", pass: /(^|\n)\.env(\s|\n|$)/.test(gitignore) || gitignore.includes(".env\n") || gitignore.includes(".env.*"), fix: "add `.env` to .gitignore" },
        { label: ".env.example present", pass: await exists(root, ".env.example"), fix: "run `lockstep create` or add .env.example" },
        { label: "gitleaks CI gate", pass: qualityYml.includes("gitleaks"), fix: "run `lockstep ci github` (adds the secret-scan gate)" },
        ...(config.security.sbom === "cyclonedx"
          ? [{ label: "CycloneDX SBOM gate", pass: qualityYml.includes("cdxgen"), fix: "run `lockstep ci github` (adds the SBOM supply-chain gate)" }]
          : []),
        { label: "no hardcoded secrets", pass: secretFindings.length === 0, fix: secretFindings.length ? `remove secrets: ${secretFindings.map((f) => `${f.file}:${f.line}`).join(", ")}` : "" },
      ],
    },
    {
      name: "Performance",
      weight: 10,
      checks: [
        { label: "bundle budgets defined", pass: Object.keys(config.standards.bundleBudget).length > 0, fix: "set standards.bundleBudget in fe.config.ts" },
      ],
    },
    {
      name: "AI readiness",
      weight: 12,
      checks:
        config.ai.assistant === "cursor"
          ? [
              { label: "Cursor rules present", pass: await exists(root, ".cursor/rules"), fix: "run `lockstep ai cursor`" },
              { label: "project-standards rule", pass: await exists(root, ".cursor/rules/project-standards.mdc"), fix: "run `lockstep ai cursor`" },
              { label: "secret-safety rule", pass: await exists(root, ".cursor/rules/secret-safety.mdc"), fix: "run `lockstep ai cursor`" },
              { label: "policy rules generated", pass: await exists(root, ".cursor/rules/policy-no-secret-values-in-code.mdc"), fix: "run `lockstep ai cursor`" },
            ]
          : [
              { label: "CLAUDE.md present", pass: await exists(root, "CLAUDE.md"), fix: "run `lockstep ai claude`" },
              { label: "skills configured", pass: await exists(root, ".claude/skills"), fix: "run `lockstep ai claude`" },
              { label: "subagents configured", pass: await exists(root, ".claude/agents"), fix: "run `lockstep ai claude`" },
              { label: "secret-guard hook", pass: settings.includes("guard-secret-read"), fix: "run `lockstep ai claude`" },
            ],
    },
    {
      name: "Governance",
      weight: 8,
      checks: [
        { label: "CODEOWNERS", pass: (await exists(root, ".github/CODEOWNERS")) || (await exists(root, "CODEOWNERS")), fix: "add .github/CODEOWNERS" },
        { label: "SECURITY.md", pass: await exists(root, "SECURITY.md"), fix: "add SECURITY.md" },
        { label: "CONTRIBUTING.md", pass: await exists(root, "CONTRIBUTING.md"), fix: "add CONTRIBUTING.md" },
      ],
    },
  ];

  let earned = 0;
  let total = 0;
  console.log(pc.bold(`\n  lockstep doctor — ${pc.cyan(root)}\n`));
  for (const d of dimensions) {
    const passed = d.checks.filter((c) => c.pass).length;
    const dimScore = d.checks.length ? (passed / d.checks.length) * d.weight : d.weight;
    earned += dimScore;
    total += d.weight;
    const bar = scoreBar(passed / d.checks.length);
    console.log(`  ${bar} ${pc.bold(d.name.padEnd(14))} ${passed}/${d.checks.length}  ${pc.dim(`(${d.weight} pts)`)}`);
    for (const c of d.checks) {
      if (c.pass) {
        console.log(`      ${pc.green("✓")} ${c.label}`);
      } else {
        console.log(`      ${pc.red("✗")} ${c.label} ${pc.dim("→ " + c.fix)}`);
      }
    }
  }

  const score = Math.round((earned / total) * 100);
  const scoreColor = score >= 85 ? pc.green : score >= 60 ? pc.yellow : pc.red;
  console.log(pc.bold(`\n  Score: ${scoreColor(`${score}/100`)}\n`));
  console.log(pc.dim("  Run `lockstep doctor --fix` to auto-apply available fixes (coming in v0.2).\n"));
  if (score < 60) process.exitCode = 1;
}

function scoreBar(ratio: number): string {
  const filled = Math.round(ratio * 8);
  const bar = "█".repeat(filled) + "░".repeat(8 - filled);
  return ratio >= 0.99 ? pc.green(bar) : ratio >= 0.5 ? pc.yellow(bar) : pc.red(bar);
}
