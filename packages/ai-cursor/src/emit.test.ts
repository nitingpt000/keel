import { describe, it, expect } from "vitest";
import { resolveConfig, ChangeManifest, GENERATED_BY, type EmitContext } from "@lockstep/core";
import { cursorEmitter } from "./index.js";

function ctx(overrides = {}): EmitContext {
  const config = resolveConfig([{ name: "demo", ai: { assistant: "cursor" }, ...overrides }]);
  return { root: "/virtual", config, manifest: new ChangeManifest("/virtual", GENERATED_BY) };
}

describe("cursorEmitter", () => {
  it("emits project-standards, secret-safety, secure-coding, and a rule per policy", async () => {
    const c = ctx();
    await cursorEmitter.emit(c);
    const paths = c.manifest.planned.map((p) => p.path);
    expect(paths).toContain(".cursor/rules/project-standards.mdc");
    expect(paths).toContain(".cursor/rules/secret-safety.mdc");
    expect(paths).toContain(".cursor/rules/secure-coding.mdc");
    // Default policy set → one scoped rule each.
    expect(paths).toContain(".cursor/rules/policy-no-fetch-in-components.mdc");
    expect(paths).toContain(".cursor/rules/policy-no-secret-values-in-code.mdc");
    expect(paths).toContain(".cursor/rules/policy-respect-module-boundaries.mdc");
  });

  it("always-applies the project standards and secret rules, scopes policy rules by globs", async () => {
    const c = ctx();
    await cursorEmitter.emit(c);
    const find = (p: string) => c.manifest.planned.find((x) => x.path === p)?.contents ?? "";

    const standards = find(".cursor/rules/project-standards.mdc");
    expect(standards).toMatch(/^---\n/);
    expect(standards).toContain("alwaysApply: true");
    expect(find(".cursor/rules/secret-safety.mdc")).toContain("alwaysApply: true");

    const fetchRule = find(".cursor/rules/policy-no-fetch-in-components.mdc");
    expect(fetchRule).toContain("alwaysApply: false");
    // no-fetch-in-components is scoped to .tsx via its policy globs; quoted so the
    // leading `**/` is valid YAML rather than an alias.
    expect(fetchRule).toContain('globs: "**/*.tsx"');
  });

  it("emits valid YAML frontmatter (quoted description + globs)", async () => {
    const c = ctx();
    await cursorEmitter.emit(c);
    const find = (p: string) => c.manifest.planned.find((x) => x.path === p)?.contents ?? "";
    // respect-module-boundaries' statement contains ": " — must be quoted, not raw.
    const boundary = find(".cursor/rules/policy-respect-module-boundaries.mdc");
    const front = boundary.split("---")[1] ?? "";
    expect(front).toMatch(/description: ".*Respect module boundaries: .*"/);
    expect(front).not.toMatch(/description: [^"]*Respect module boundaries: /);
  });

  it("derives coverage thresholds and deploy auth from config", async () => {
    const c = ctx({ standards: { coverage: { statements: 92 } }, deploy: { auth: "oidc" } });
    await cursorEmitter.emit(c);
    const find = (p: string) => c.manifest.planned.find((x) => x.path === p)?.contents ?? "";
    expect(find(".cursor/rules/project-standards.mdc")).toContain("statements ≥ 92%");
    expect(find(".cursor/rules/secure-coding.mdc")).toContain("Deploy auth is **oidc**");
  });

  it("emits nothing when the assistant is not cursor", async () => {
    const c = ctx({ ai: { assistant: "claude" } });
    await cursorEmitter.emit(c);
    expect(c.manifest.planned).toHaveLength(0);
  });
});
