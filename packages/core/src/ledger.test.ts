import { describe, it, expect } from "vitest";
import { classifyOwnership, sha256, type Ledger } from "./ledger.js";

function ledgerWith(path: string, contents: string): Ledger {
  return { version: "0.1.0", entries: { [path]: { hash: sha256(contents), version: "0.1.0", command: "create", at: "t" } } };
}

describe("classifyOwnership", () => {
  it("new: not in ledger, absent on disk", () => {
    expect(classifyOwnership("a.md", null, { version: "0", entries: {} })).toBe("new");
  });

  it("conflict: not in ledger but present on disk (user's own file)", () => {
    expect(classifyOwnership("a.md", "user content", { version: "0", entries: {} })).toBe("conflict");
  });

  it("managed-clean: in ledger, disk matches recorded hash", () => {
    const l = ledgerWith("a.md", "generated");
    expect(classifyOwnership("a.md", "generated", l)).toBe("managed-clean");
  });

  it("managed-drift: in ledger, disk edited since generated", () => {
    const l = ledgerWith("a.md", "generated");
    expect(classifyOwnership("a.md", "generated + user edit", l)).toBe("managed-drift");
  });

  it("new: ledgered but deleted on disk → safe to recreate", () => {
    const l = ledgerWith("a.md", "generated");
    expect(classifyOwnership("a.md", null, l)).toBe("new");
  });
});
