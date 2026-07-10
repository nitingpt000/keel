import { describe, it, expect } from "vitest";
import { resolveConfig, ChangeManifest, GENERATED_BY, type EmitContext } from "@lockstep/core";
import { claudeEmitter } from "./index.js";

function ctx(overrides = {}): EmitContext {
  const config = resolveConfig([{ name: "demo", ai: { assistant: "claude" }, ...overrides }]);
  return { root: "/virtual", config, manifest: new ChangeManifest("/virtual", GENERATED_BY) };
}

describe("claudeEmitter", () => {
  it("emits CLAUDE.md, skills, subagents, commands, and hooks", async () => {
    const c = ctx();
    await claudeEmitter.emit(c);
    const paths = c.manifest.planned.map((p) => p.path);
    expect(paths).toContain("CLAUDE.md");
    expect(paths).toContain(".claude/skills/new-component/SKILL.md");
    expect(paths).toContain(".claude/agents/security-reviewer.md");
    expect(paths).toContain(".claude/commands/check.md");
    expect(paths).toContain(".claude/settings.json");
  });

  it("derives the secret-safety clause and policy set from config", async () => {
    const c = ctx();
    await claudeEmitter.emit(c);
    const claudeMd = c.manifest.planned.find((p) => p.path === "CLAUDE.md")?.contents ?? "";
    expect(claudeMd).toContain("Never read, print, echo");
    expect(claudeMd).toContain("no-fetch-in-components");
    expect(claudeMd).toContain("no-secret-values-in-code");
  });

  it("wires the guard-secret-read hook into settings.json", async () => {
    const c = ctx();
    await claudeEmitter.emit(c);
    const settings = c.manifest.planned.find((p) => p.path === ".claude/settings.json")?.contents ?? "";
    expect(settings).toContain("lockstep guard-secret-read");
    expect(JSON.parse(settings).hooks.PreToolUse[0].matcher).toBe("Read");
  });

  it("emits nothing when the assistant is not claude", async () => {
    const c = ctx({ ai: { assistant: "none" } });
    await claudeEmitter.emit(c);
    expect(c.manifest.planned).toHaveLength(0);
  });
});
