import { describe, it, expect } from "vitest";
import { resolveConfig, ConfigError } from "./resolve.js";
import { effectivePolicies } from "../policies.js";

describe("resolveConfig", () => {
  it("fills defaults from an empty config", () => {
    const c = resolveConfig([{}]);
    expect(c.framework).toBe("vite-react");
    expect(c.monorepo.tool).toBe("turbo");
    expect(c.ci.oidc).toBe(true);
    expect(c.deploy.auth).toBe("oidc");
    expect(c.standards.coverage.statements).toBe(80);
  });

  it("applies layers last-wins", () => {
    const c = resolveConfig([
      { framework: "vite-react", ci: { provider: "github" } },
      { framework: "next" },
      { deploy: { target: "vercel" } },
    ]);
    expect(c.framework).toBe("next");
    expect(c.deploy.target).toBe("vercel");
    expect(c.ci.provider).toBe("github");
  });

  it("concatenates and dedupes policies across layers", () => {
    const c = resolveConfig([
      { standards: { policies: [{ id: "a", statement: "one" }] } },
      { standards: { policies: [{ id: "a", statement: "one-updated" }, { id: "b", statement: "two" }] } },
    ]);
    const ids = c.standards.policies.map((p) => p.id).sort();
    expect(ids).toEqual(["a", "b"]);
    expect(c.standards.policies.find((p) => p.id === "a")?.statement).toBe("one-updated");
  });

  it("throws a readable ConfigError on invalid input", () => {
    expect(() => resolveConfig([{ framework: "svelte" as never }])).toThrow(ConfigError);
  });

  it("merges default policies with repo-local ones", () => {
    const c = resolveConfig([{ standards: { policies: [{ id: "org-rule", statement: "org" }] } }]);
    const eff = effectivePolicies(c);
    expect(eff.some((p) => p.id === "no-secret-values-in-code")).toBe(true);
    expect(eff.some((p) => p.id === "org-rule")).toBe(true);
  });
});
