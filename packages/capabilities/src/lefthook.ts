import { VERSIONS, type Capability } from "./types.js";

/** Fast pre-commit hooks (§5.2): format + lint staged files, block on secrets. */
export const lefthookCapability: Capability = {
  name: "lefthook",
  description: "Lefthook pre-commit: format + lint staged files and a secret-scan guard.",
  async apply(ctx) {
    await ctx.manifest.write(
      "lefthook.yml",
      `# generated-by: lockstep
pre-commit:
  parallel: true
  commands:
    format:
      glob: "*.{ts,tsx,js,jsx,json,css,md}"
      run: pnpm prettier --write {staged_files} && git add {staged_files}
    lint:
      glob: "*.{ts,tsx}"
      run: pnpm eslint {staged_files}
    secrets:
      run: lockstep check --only=secrets --quiet
`,
      "pre-commit hooks",
    );
    await ctx.manifest.mergeJson(
      "package.json",
      {
        devDependencies: { lefthook: VERSIONS.lefthook },
        scripts: { prepare: "lefthook install" },
      },
      "wire lefthook",
    );
  },
};
