import { VERSIONS, type Capability } from "./types.js";

/**
 * Changesets release wiring (§5.4, §9). Config + release scripts that the
 * generated `release.yml` already calls (`changeset version` / `publish`). The
 * `cut-release` skill drives the human flow; `lockstep release` runs the preflight.
 */
export const changesetsCapability: Capability = {
  name: "changesets",
  description: "Changesets config + version/release scripts + README for contributors.",
  async apply(ctx) {
    await ctx.manifest.write(
      ".changeset/config.json",
      JSON.stringify(
        {
          $schema: "https://unpkg.com/@changesets/config@3.0.0/schema.json",
          changelog: "@changesets/cli/changelog",
          commit: false,
          fixed: [],
          linked: [],
          access: "restricted",
          baseBranch: "main",
          updateInternalDependencies: "patch",
          ignore: [],
        },
        null,
        2,
      ) + "\n",
      "changesets config",
    );
    await ctx.manifest.write(
      ".changeset/README.md",
      `# Changesets\n\nThis folder holds pending release notes. Add one with \`pnpm changeset\`\n(or \`lockstep release --new\`). CI turns accumulated changesets into a version bump\nand changelog on merge to \`main\`.\n`,
      "changesets readme",
    );
    await ctx.manifest.mergeJson(
      "package.json",
      {
        devDependencies: { "@changesets/cli": VERSIONS["@changesets/cli"] },
        scripts: {
          changeset: "changeset",
          version: "changeset version",
          release: "changeset publish",
        },
      },
      "wire changesets",
    );
  },
};
