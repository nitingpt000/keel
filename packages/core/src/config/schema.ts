import { z } from "zod";

/**
 * The Lockstep config schema — the single source of truth (§6 of the spec).
 *
 * One resolved config drives: scaffold blueprints, CI quality gates, deploy
 * pipelines, and AI-assistant guardrails. Every downstream emitter reads from
 * the object this schema validates, so CI and the AI config can never diverge.
 */

export const FrameworkSchema = z.enum([
  "vite-react",
  "next",
  "remix",
  "astro",
  "tanstack-start",
]);
export type Framework = z.infer<typeof FrameworkSchema>;

export const MonorepoToolSchema = z.enum(["turbo", "nx", "lerna", "none"]);

export const MonorepoSchema = z.object({
  tool: MonorepoToolSchema.default("turbo"),
  remoteCache: z.enum(["turbo", "nx-cloud", "none"]).default("none"),
});

/**
 * A named policy rule. This is what makes §6 work: one rule authored here is
 * emitted as an ESLint rule, a CI gate, a CLAUDE.md line, and a CONTRIBUTING
 * bullet. Every consumer reads the same `PolicyRule[]`.
 */
export const PolicyRuleSchema = z.object({
  /** kebab-case stable id, e.g. "no-fetch-in-components". */
  id: z.string().regex(/^[a-z0-9-]+$/, "policy id must be kebab-case"),
  /** Human sentence — used verbatim in CONTRIBUTING and CLAUDE.md. */
  statement: z.string().min(1),
  /** Why the rule exists — shown to humans and the AI. */
  rationale: z.string().default(""),
  severity: z.enum(["off", "warn", "error"]).default("error"),
  /** Optional ESLint rule id this policy maps to, e.g. "no-restricted-imports". */
  eslintRule: z.string().optional(),
  /** Glob scope for the rule (used by Cursor .mdc + ESLint overrides). */
  globs: z.array(z.string()).default(["**/*.{ts,tsx}"]),
});
export type PolicyRule = z.infer<typeof PolicyRuleSchema>;

export const StandardsSchema = z.object({
  typescript: z.enum(["strict", "loose"]).default("strict"),
  lint: z
    .object({
      boundaries: z.boolean().default(true),
      a11y: z.boolean().default(true),
      noConsole: z.enum(["off", "warn", "error"]).default("warn"),
    })
    .default({}),
  coverage: z
    .object({
      statements: z.number().min(0).max(100).default(80),
      branches: z.number().min(0).max(100).default(75),
    })
    .default({}),
  /** Per-app bundle budgets, e.g. { "apps/portal": "180kb" }. */
  bundleBudget: z.record(z.string(), z.string()).default({}),
  /** Extra org policy rules layered on top of the preset defaults. */
  policies: z.array(PolicyRuleSchema).default([]),
});

export const CiSchema = z.object({
  provider: z.enum(["github", "gitlab", "azure"]).default("github"),
  previews: z.boolean().default(true),
  affectedOnly: z.boolean().default(true),
  oidc: z.boolean().default(true),
});

export const DeploySchema = z.object({
  target: z
    .enum(["s3-cloudfront", "vercel", "netlify", "cloudflare", "k8s", "none"])
    .default("s3-cloudfront"),
  auth: z.enum(["oidc", "static-keys"]).default("oidc"),
});

export const AiSchema = z.object({
  assistant: z.enum(["claude", "cursor", "agnostic", "none"]).default("claude"),
  generatePlugin: z.boolean().default(false),
});

export const SecuritySchema = z.object({
  secretScan: z.enum(["gitleaks", "none"]).default("gitleaks"),
  sbom: z.enum(["cyclonedx", "none"]).default("cyclonedx"),
  envExample: z.boolean().default(true),
});

/**
 * The user-facing config shape (all fields optional at the input boundary —
 * presets and defaults fill the gaps). `ResolvedConfig` is the post-merge,
 * fully-populated object emitters consume.
 */
export const KeelConfigInputSchema = z.object({
  /** Preset package names/objects, composed left→right (last wins). */
  extends: z.array(z.union([z.string(), z.record(z.string(), z.unknown())])).default([]),
  name: z.string().optional(),
  framework: FrameworkSchema.default("vite-react"),
  monorepo: MonorepoSchema.default({}),
  standards: StandardsSchema.default({}),
  ci: CiSchema.default({}),
  deploy: DeploySchema.default({}),
  ai: AiSchema.default({}),
  security: SecuritySchema.default({}),
});

export type KeelConfigInput = z.input<typeof KeelConfigInputSchema>;
export type ResolvedConfig = z.infer<typeof KeelConfigInputSchema>;
