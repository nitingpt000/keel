import { describe, it, expect } from "vitest";
import { resolveConfig, ChangeManifest, GENERATED_BY, type EmitContext } from "@keel/core";
import { renderScaffold } from "./index.js";

function ctx(overrides = {}): EmitContext {
  const config = resolveConfig([{ name: "demo", ...overrides }]);
  return { root: "/virtual", config, manifest: new ChangeManifest("/virtual", GENERATED_BY) };
}

const fileOf = (files: ReturnType<typeof renderScaffold>, path: string) =>
  files.find((f) => f.path === path)?.contents ?? "";

describe("renderScaffold", () => {
  it("approves esbuild and unrs-resolver as built dependencies", () => {
    // unrs-resolver backs eslint-import-resolver-typescript (the boundaries rule);
    // without it the generated app's lint can't resolve imports in CI.
    const ws = fileOf(renderScaffold(ctx()), "pnpm-workspace.yaml");
    expect(ws).toContain("onlyBuiltDependencies");
    expect(ws).toContain("- esbuild");
    expect(ws).toContain("- unrs-resolver");
  });

  it("type-checks with --noEmit so `pnpm build` doesn't pollute src/ with .js", () => {
    const pkg = JSON.parse(fileOf(renderScaffold(ctx()), "apps/web/package.json"));
    expect(pkg.scripts.build).toBe("tsc --noEmit && vite build");
    expect(pkg.scripts.build).not.toContain("tsc -b");
  });

  it("emits a runnable app entrypoint and typed API client", () => {
    const files = renderScaffold(ctx()).map((f) => f.path);
    expect(files).toContain("apps/web/src/App.tsx");
    expect(files).toContain("apps/web/src/lib/api/index.ts");
    expect(files).toContain("fe.config.ts");
  });
});
