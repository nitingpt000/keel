import { defineConfig } from "@lockstep/core";

// The single source of truth. Change a rule here and re-run `lockstep ai claude`
// + `lockstep ci github` so gates and AI guardrails stay in lockstep.
export default defineConfig({
  name: "vite-react-cursor",
  framework: "vite-react",
  monorepo: { tool: "turbo" },
  standards: {
    typescript: "strict",
    coverage: { statements: 80, branches: 75 },
    bundleBudget: {"apps/web":"180kb"},
  },
  ci: { provider: "github", previews: true, affectedOnly: true, oidc: true },
  deploy: { target: "s3-cloudfront", auth: "oidc" },
  ai: { assistant: "cursor" },
  security: { secretScan: "gitleaks", sbom: "cyclonedx", envExample: true },
});
