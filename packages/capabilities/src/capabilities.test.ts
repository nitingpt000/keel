import { describe, it, expect } from "vitest";
import { resolveConfig, ChangeManifest, GENERATED_BY, type EmitContext } from "@lockstep/core";
import { applyCapabilities, CAPABILITIES } from "./index.js";

function ctx(overrides = {}): EmitContext {
  const config = resolveConfig([{ name: "demo", ...overrides }]);
  return { root: "/virtual", config, manifest: new ChangeManifest("/virtual", GENERATED_BY) };
}
function file(c: EmitContext, path: string): string {
  return c.manifest.planned.find((p) => p.path === path)?.contents ?? "";
}

describe("capabilities", () => {
  it("registers the documented set", () => {
    expect(Object.keys(CAPABILITIES).sort()).toEqual(["changesets", "eslint", "lefthook", "prettier"]);
  });

  it("eslint generates a config with the policy-derived fetch rule", async () => {
    const c = ctx();
    await applyCapabilities(c, ["eslint"]);
    const cfg = file(c, "eslint.config.js");
    expect(cfg).toContain("no-restricted-globals");
    expect(cfg).toContain("typed API client"); // the policy's custom message
    expect(cfg).toContain("boundaries/element-types"); // boundaries on by default
  });

  it("eslint patches package.json with deps and a lint script", async () => {
    const c = ctx();
    await applyCapabilities(c, ["eslint"]);
    const pkg = JSON.parse(file(c, "package.json"));
    expect(pkg.scripts.lint).toBe("eslint .");
    expect(pkg.devDependencies).toHaveProperty("typescript-eslint");
    expect(pkg.devDependencies).toHaveProperty("eslint-plugin-jsx-a11y");
  });

  it("merges multiple capabilities into one package.json without clobbering", async () => {
    const c = ctx();
    await applyCapabilities(c, ["eslint", "prettier", "changesets"]);
    const writes = c.manifest.planned.filter((p) => p.path === "package.json");
    expect(writes).toHaveLength(1); // mergeJson dedupes to a single write
    const pkg = JSON.parse(writes[0]!.contents ?? "{}");
    expect(pkg.scripts).toMatchObject({
      lint: "eslint .",
      format: "prettier --write .",
      release: "changeset publish",
    });
    expect(pkg.devDependencies).toHaveProperty("prettier");
    expect(pkg.devDependencies).toHaveProperty("@changesets/cli");
  });

  it("respects lint.boundaries=false", async () => {
    const c = ctx({ standards: { lint: { boundaries: false } } });
    await applyCapabilities(c, ["eslint"]);
    expect(file(c, "eslint.config.js")).not.toContain("boundaries/element-types");
  });

  it("reports unknown capabilities", async () => {
    const c = ctx();
    const { applied, unknown } = await applyCapabilities(c, ["eslint", "nope"]);
    expect(applied).toEqual(["eslint"]);
    expect(unknown).toEqual(["nope"]);
  });
});
