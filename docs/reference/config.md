# Configuration — `fe.config.ts`

`fe.config.ts` is Lockstep's single source of truth. Everything — scaffolds, CI
gates, deploy pipelines, and AI guardrails — is derived from the object it
exports. Edit it and re-run the relevant command (`lockstep ai …`, `lockstep ci …`,
`lockstep upgrade`) to propagate changes.

```ts
import { defineConfig } from "@lockstep/core";

export default defineConfig({
  name: "acme-portal",
  framework: "vite-react",
  monorepo: { tool: "turbo" },
  standards: {
    typescript: "strict",
    coverage: { statements: 80, branches: 75 },
    bundleBudget: { "apps/web": "180kb" },
  },
  ci: { provider: "github", previews: true, affectedOnly: true, oidc: true },
  deploy: { target: "s3-cloudfront", auth: "oidc" },
  ai: { assistant: "claude" },
  security: { secretScan: "gitleaks", sbom: "cyclonedx", envExample: true },
});
```

All fields are optional at the input boundary — presets and defaults fill the
gaps. Below, **bold** marks the default.

## Top level

| Field | Type | Description |
| --- | --- | --- |
| `extends` | `string[]` \| objects | Presets composed left → right (last wins). |
| `name` | `string` | Project name, used in generated output. |
| `framework` | `vite-react` \| `next` \| `remix` \| `astro` \| `tanstack-start` | **`vite-react`** |

## `monorepo`

| Field | Type | Description |
| --- | --- | --- |
| `tool` | `turbo` \| `nx` \| `lerna` \| `none` | **`turbo`** |
| `remoteCache` | `turbo` \| `nx-cloud` \| `none` | **`none`** |

## `standards`

| Field | Type | Description |
| --- | --- | --- |
| `typescript` | `strict` \| `loose` | **`strict`** |
| `lint.boundaries` | `boolean` | Enforce module boundaries. **`true`** |
| `lint.a11y` | `boolean` | Enable jsx-a11y rules. **`true`** |
| `lint.noConsole` | `off` \| `warn` \| `error` | **`warn`** |
| `coverage.statements` | `number` (0–100) | **`80`** |
| `coverage.branches` | `number` (0–100) | **`75`** |
| `bundleBudget` | `Record<string,string>` | Per-app budgets, e.g. `{ "apps/web": "180kb" }`. |
| `policies` | `PolicyRule[]` | Org rules layered on the defaults (see below). |

## `ci`

| Field | Type | Description |
| --- | --- | --- |
| `provider` | `github` \| `gitlab` \| `azure` | **`github`** (only `github` is emitted today) |
| `previews` | `boolean` | Deploy PR previews. **`true`** |
| `affectedOnly` | `boolean` | Run gates on affected packages only. **`true`** |
| `oidc` | `boolean` | Use OIDC in CI. **`true`** |

## `deploy`

| Field | Type | Description |
| --- | --- | --- |
| `target` | `s3-cloudfront` \| `vercel` \| `netlify` \| `cloudflare` \| `k8s` \| `none` | **`s3-cloudfront`** |
| `auth` | `oidc` \| `static-keys` | **`oidc`** — static keys emit a loud warning. |

## `ai`

| Field | Type | Description |
| --- | --- | --- |
| `assistant` | `claude` \| `cursor` \| `agnostic` \| `none` | **`claude`** |
| `generatePlugin` | `boolean` | **`false`** |

## `security`

| Field | Type | Description |
| --- | --- | --- |
| `secretScan` | `gitleaks` \| `none` | **`gitleaks`** |
| `sbom` | `cyclonedx` \| `none` | **`cyclonedx`** |
| `envExample` | `boolean` | Emit `.env.example`. **`true`** |

## `PolicyRule`

The atom of Lockstep's model. Author these in `standards.policies`; they merge with
`DEFAULT_POLICIES` (deduped by `id`).

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` (kebab-case) | Stable id, e.g. `no-fetch-in-components`. |
| `statement` | `string` | The rule, used verbatim in CLAUDE.md / Cursor / CONTRIBUTING. |
| `rationale` | `string` | Why it exists. **`""`** |
| `severity` | `off` \| `warn` \| `error` | **`error`** |
| `eslintRule` | `string?` | ESLint rule id this policy maps to (enables a real lint rule). |
| `globs` | `string[]` | Scope. **`["**/*.{ts,tsx}"]`** |

```ts
standards: {
  policies: [
    {
      id: "no-moment-js",
      statement: "Use `date-fns`, not `moment` — moment is deprecated and heavy.",
      severity: "error",
      eslintRule: "no-restricted-imports",
      globs: ["**/*.{ts,tsx}"],
    },
  ],
}
```

See [Core Concepts](/guide/concepts) for how one policy becomes an ESLint rule, a
CI gate, and AI guardrails at once.
