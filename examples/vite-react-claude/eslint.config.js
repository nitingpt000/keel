// generated-by: lockstep — derived from the policy set in fe.config.ts.
// Edit policies in fe.config.ts and re-run `lockstep add eslint`, don't hand-edit.
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import jsxA11y from "eslint-plugin-jsx-a11y";
import boundaries from "eslint-plugin-boundaries";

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
      "no-console": "warn",
    },
  },
  { files: ["**/*.tsx"], plugins: { "jsx-a11y": jsxA11y }, rules: jsxA11y.configs.recommended.rules },
  {
    // Policy: no-fetch-in-components — Never call `fetch` directly in a component — use the typed API client in `src/lib/api`.
    files: ["**/*.tsx"],
    rules: {
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "Use the typed API client in src/lib/api instead of fetch() in components." },
      ],
    },
  },
  {
    // Policy: respect-module-boundaries — Respect module boundaries: `features/*` may not import from `apps/*`, and packages may not import app code.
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
        "error",
        {
          default: "allow",
          rules: [
            { from: ["feature"], disallow: ["app"], message: "features/* may not import apps/*" },
            { from: ["package"], disallow: ["app", "feature"], message: "packages may not import app code" },
          ],
        },
      ],
    },
  },
  { files: ["**/*.test.{ts,tsx}"], rules: { "no-console": "off" } },
);
