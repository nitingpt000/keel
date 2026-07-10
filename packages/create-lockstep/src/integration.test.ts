import { describe, it, expect } from "vitest";
import { buildProgram, run } from "@lockstep/cli";

// create-lockstep forwards to `lockstep create` via @lockstep/cli's library export. These
// tests pin the contract it depends on, so a change to the CLI can't silently
// break `npm create lockstep`.
describe("create-lockstep ↔ @lockstep/cli contract", () => {
  it("exposes a callable run()", () => {
    expect(typeof run).toBe("function");
  });

  it("still has a `create` command with a project-name argument", () => {
    const create = buildProgram().commands.find((c) => c.name() === "create");
    expect(create).toBeDefined();
    // The wrapper passes `["create", <name>, ...flags]`; the create command must
    // accept a positional name and the --yes/--ai flags we advertise.
    const usage = create!.usage();
    expect(usage).toContain("[name]");
    const optionFlags = create!.options.map((o) => o.long);
    expect(optionFlags).toEqual(expect.arrayContaining(["--yes", "--ai", "--dry-run"]));
  });
});
