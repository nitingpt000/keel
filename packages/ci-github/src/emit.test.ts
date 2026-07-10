import { describe, it, expect } from "vitest";
import { resolveConfig, ChangeManifest, GENERATED_BY, type EmitContext } from "@lockstep/core";
import { githubCiEmitter } from "./index.js";

function ctx(overrides = {}): EmitContext {
  const config = resolveConfig([{ name: "demo", ...overrides }]);
  return { root: "/virtual", config, manifest: new ChangeManifest("/virtual", GENERATED_BY) };
}

function file(c: EmitContext, path: string): string {
  return c.manifest.planned.find((p) => p.path === path)?.contents ?? "";
}

describe("githubCiEmitter", () => {
  it("emits the reusable-workflow chain", async () => {
    const c = ctx();
    await githubCiEmitter.emit(c);
    const paths = c.manifest.planned.map((p) => p.path);
    expect(paths).toEqual(
      expect.arrayContaining([
        ".github/workflows/quality-gates.yml",
        ".github/workflows/pull-request.yml",
        ".github/workflows/release.yml",
        ".github/workflows/deploy.yml",
      ]),
    );
  });

  it("uses OIDC (role-to-assume) and never static keys by default", async () => {
    const c = ctx();
    await githubCiEmitter.emit(c);
    const deploy = file(c, ".github/workflows/deploy.yml");
    expect(deploy).toContain("role-to-assume");
    expect(deploy).toContain("id-token: write");
    expect(deploy).not.toContain("aws-access-key-id");
  });

  it("falls back to static keys with a loud warning when requested", async () => {
    const c = ctx({ deploy: { target: "s3-cloudfront", auth: "static-keys" } });
    await githubCiEmitter.emit(c);
    const deploy = file(c, ".github/workflows/deploy.yml");
    expect(deploy).toContain("aws-access-key-id");
    expect(deploy).toContain("WARNING");
  });

  it("adds the gitleaks secret-scan gate to quality-gates", async () => {
    const c = ctx();
    await githubCiEmitter.emit(c);
    expect(file(c, ".github/workflows/quality-gates.yml")).toContain("gitleaks");
  });

  it("produces and uploads a CycloneDX SBOM by default", async () => {
    const c = ctx();
    await githubCiEmitter.emit(c);
    const gates = file(c, ".github/workflows/quality-gates.yml");
    expect(gates).toContain("Generate CycloneDX SBOM");
    expect(gates).toContain("cdxgen");
    expect(gates).toContain("sbom.cdx.json");
    expect(gates).toContain("actions/upload-artifact");
  });

  it("omits the SBOM gate when security.sbom is none", async () => {
    const c = ctx({ security: { sbom: "none" } });
    await githubCiEmitter.emit(c);
    const gates = file(c, ".github/workflows/quality-gates.yml");
    expect(gates).not.toContain("cdxgen");
    expect(gates).not.toContain("CycloneDX SBOM");
  });
});
