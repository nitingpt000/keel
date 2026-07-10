import { effectivePolicies, type EmitContext, type PolicyRule } from "@lockstep/core";
import { VERSIONS, type Capability } from "./types.js";

const sev = (s: PolicyRule["severity"]): string => (s === "off" ? "off" : s === "warn" ? "warn" : "error");

/**
 * Render extra ESLint rule blocks from the policy set — the §6 payoff: the same
 * `PolicyRule[]` that feeds CLAUDE.md and CONTRIBUTING now becomes real, failing
 * lint rules. Only policies with a known `eslintRule` mapping produce a rule.
 */
function renderPolicyBlocks(ctx: EmitContext): string {
  const policies = effectivePolicies(ctx.config);
  const blocks: string[] = [];

  const fetchRule = policies.find((p) => p.id === "no-fetch-in-components");
  if (fetchRule && fetchRule.severity !== "off") {
    blocks.push(`  {
    // Policy: ${fetchRule.id} — ${fetchRule.statement}
    files: ["**/*.tsx"],
    rules: {
      "no-restricted-globals": [
        "${sev(fetchRule.severity)}",
        { name: "fetch", message: "Use the typed API client in src/lib/api instead of fetch() in components." },
      ],
    },
  }`);
  }

  const boundaryRule = policies.find((p) => p.id === "respect-module-boundaries");
  if (ctx.config.standards.lint.boundaries && boundaryRule && boundaryRule.severity !== "off") {
    blocks.push(`  {
    // Policy: ${boundaryRule.id} — ${boundaryRule.statement}
    files: ["**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      // Order matters: the first matching element wins, so the more specific
      // "feature" pattern must precede the broader "app" one.
      "boundaries/elements": [
        { type: "feature", mode: "full", pattern: "apps/*/src/features/*/**" },
        { type: "app", mode: "full", pattern: "apps/*/src/**" },
        { type: "package", mode: "full", pattern: "packages/*/**" },
      ],
      // TS-aware resolver so boundaries can resolve extensionless imports.
      "import/resolver": { typescript: { alwaysTryTypes: true }, node: true },
    },
    rules: {
      "boundaries/element-types": [
        "${sev(boundaryRule.severity)}",
        {
          default: "allow",
          rules: [
            { from: ["feature"], disallow: ["app"], message: "features/* may not import apps/*" },
            { from: ["package"], disallow: ["app", "feature"], message: "packages may not import app code" },
          ],
        },
      ],
    },
  }`);
  }

  return blocks.join(",\n");
}

function renderEslintConfig(ctx: EmitContext): string {
  const a11y = ctx.config.standards.lint.a11y;
  const noConsole = ctx.config.standards.lint.noConsole;
  const boundaries = ctx.config.standards.lint.boundaries;

  const imports = [
    `import js from "@eslint/js";`,
    `import tseslint from "typescript-eslint";`,
    `import globals from "globals";`,
    a11y ? `import jsxA11y from "eslint-plugin-jsx-a11y";` : "",
    boundaries ? `import boundaries from "eslint-plugin-boundaries";` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const policyBlocks = renderPolicyBlocks(ctx);

  return `// generated-by: lockstep — derived from the policy set in fe.config.ts.
// Edit policies in fe.config.ts and re-run \`lockstep add eslint\`, don't hand-edit.
${imports}

export default tseslint.config(
  { ignores: ["**/dist/**", "**/node_modules/**", "**/.turbo/**", "**/coverage/**", "**/*.config.*"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      "no-console": "${noConsole}",
    },
  },${
    a11y
      ? `
  { files: ["**/*.tsx"], plugins: { "jsx-a11y": jsxA11y }, rules: jsxA11y.configs.recommended.rules },`
      : ""
  }${policyBlocks ? "\n" + policyBlocks + "," : ""}
  { files: ["**/*.test.{ts,tsx}"], rules: { "no-console": "off" } },
);
`;
}

export const eslintCapability: Capability = {
  name: "eslint",
  description: "Flat ESLint config generated from the policy set + lint script and deps.",
  async apply(ctx) {
    await ctx.manifest.write("eslint.config.js", renderEslintConfig(ctx), "policy-driven lint config");

    const devDeps: Record<string, string> = {
      eslint: VERSIONS.eslint,
      "@eslint/js": VERSIONS["@eslint/js"],
      "typescript-eslint": VERSIONS["typescript-eslint"],
      globals: VERSIONS.globals,
    };
    if (ctx.config.standards.lint.a11y) devDeps["eslint-plugin-jsx-a11y"] = VERSIONS["eslint-plugin-jsx-a11y"];
    if (ctx.config.standards.lint.boundaries) {
      devDeps["eslint-plugin-boundaries"] = VERSIONS["eslint-plugin-boundaries"];
      devDeps["eslint-import-resolver-typescript"] = VERSIONS["eslint-import-resolver-typescript"];
    }

    await ctx.manifest.mergeJson(
      "package.json",
      { devDependencies: devDeps, scripts: { lint: "eslint .", "lint:fix": "eslint . --fix" } },
      "wire eslint",
    );
  },
};
