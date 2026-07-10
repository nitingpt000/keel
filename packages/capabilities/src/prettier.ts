import { VERSIONS, type Capability } from "./types.js";

export const prettierCapability: Capability = {
  name: "prettier",
  description: "Prettier config, ignore file, format scripts, and deps (also powers `lockstep fmt`).",
  async apply(ctx) {
    await ctx.manifest.write(
      ".prettierrc.json",
      JSON.stringify(
        { semi: true, singleQuote: false, printWidth: 100, trailingComma: "all" },
        null,
        2,
      ) + "\n",
      "prettier config",
    );
    await ctx.manifest.write(
      ".prettierignore",
      ["dist", "node_modules", ".turbo", "coverage", "pnpm-lock.yaml"].join("\n") + "\n",
      "prettier ignore",
    );
    await ctx.manifest.mergeJson(
      "package.json",
      {
        devDependencies: { prettier: VERSIONS.prettier },
        scripts: { format: "prettier --write .", "format:check": "prettier --check ." },
      },
      "wire prettier",
    );
  },
};
