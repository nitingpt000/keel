import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { ChangeManifest } from "./manifest.js";
import { readLedger } from "./ledger.js";

let root: string;

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "lockstep-manifest-"));
});
afterEach(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

describe("ChangeManifest", () => {
  it("classifies create/overwrite/skip against disk", async () => {
    await fs.writeFile(path.join(root, "keep.txt"), "same");
    await fs.writeFile(path.join(root, "change.txt"), "old");
    const m = new ChangeManifest(root, "lockstep@test");
    await m.write("new.txt", "hello");
    await m.write("keep.txt", "same");
    await m.write("change.txt", "new");
    const kinds = Object.fromEntries(m.planned.map((c) => [c.path, c.kind]));
    expect(kinds).toEqual({ "new.txt": "create", "keep.txt": "skip", "change.txt": "overwrite" });
  });

  it("mergeJson deep-merges and marks the change merge-safe", async () => {
    await fs.writeFile(path.join(root, "package.json"), JSON.stringify({ scripts: { dev: "vite" }, devDependencies: { vite: "^6" } }));
    const m = new ChangeManifest(root, "lockstep@test");
    await m.mergeJson("package.json", { scripts: { lint: "eslint ." }, devDependencies: { eslint: "^9" } });
    const change = m.planned.find((c) => c.path === "package.json")!;
    expect(change.mergeSafe).toBe(true);
    const pkg = JSON.parse(change.contents!);
    expect(pkg.scripts).toEqual({ dev: "vite", lint: "eslint ." });
    expect(pkg.devDependencies).toEqual({ vite: "^6", eslint: "^9" });
  });

  it("apply + recordLedger writes files and a ledger keyed by path/hash", async () => {
    const m = new ChangeManifest(root, "lockstep@test");
    await m.write("a.txt", "A");
    await m.write("b.txt", "B");
    await m.apply();
    await m.recordLedger("0.1.0", "create", "2026-01-01T00:00:00Z");
    expect(await fs.readFile(path.join(root, "a.txt"), "utf8")).toBe("A");
    const ledger = await readLedger(root);
    expect(ledger.version).toBe("0.1.0");
    expect(Object.keys(ledger.entries).sort()).toEqual(["a.txt", "b.txt"]);
  });

  it("retain drops changes before apply", async () => {
    const m = new ChangeManifest(root, "lockstep@test");
    await m.write("keep.txt", "keep");
    await m.write("drop.txt", "drop");
    m.retain((c) => c.path !== "drop.txt");
    await m.apply();
    expect(await fs.readFile(path.join(root, "keep.txt"), "utf8")).toBe("keep");
    await expect(fs.access(path.join(root, "drop.txt"))).rejects.toThrow();
  });
});
